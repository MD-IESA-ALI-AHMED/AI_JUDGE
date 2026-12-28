// End-to-end API tests against a stand-in model and a temporary database
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';

const API_PORT = 5099;
const MODEL_PORT = 5098;
const MONGODB_URI = `mongodb://127.0.0.1:27017/ai-debate-judge-test-${process.pid}`;
const SECRET = 'test-secret';

let server;
let model;
let modelDown = false;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`http://127.0.0.1:${API_PORT}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

const register = async name =>
  (await call('POST', '/auth/register', { body: { username: name, email: `${name}@test.local`, password: 'password123' } })).body.token;

const settle = () => new Promise(resolve => setTimeout(resolve, 700));

before(async () => {
  model = http.createServer((req, res) => {
    let data = '';
    req.on('data', chunk => (data += chunk));
    req.on('end', () => {
      if (modelDown) return res.writeHead(500).end();
      const { arguments: text } = JSON.parse(data);
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ score: text.includes('strong') ? 8 : 4, justification: 'why', improvements: 'how' }));
    });
  }).listen(MODEL_PORT);

  server = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, PORT: String(API_PORT), MONGODB_URI, JWT_SECRET: SECRET, MODEL_URL: `http://127.0.0.1:${MODEL_PORT}` },
    stdio: 'ignore'
  });

  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      await fetch(`http://127.0.0.1:${API_PORT}/`);
      return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }
  throw new Error('API did not start. Is MongoDB running?');
});

after(async () => {
  server.kill();
  model.close();
  await mongoose.connect(MONGODB_URI);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('logins are signed with the configured secret', async () => {
  const jwt = (await import('jsonwebtoken')).default;
  const token = await register('signer');
  assert.ok(jwt.verify(token, SECRET));
});

test('bad credentials input is rejected', async () => {
  const short = await call('POST', '/auth/register', { body: { username: 'x', email: 'x@test.local', password: 'short' } });
  assert.equal(short.status, 400);
  const injected = await call('POST', '/auth/login', { body: { email: { $ne: null }, password: 'password123' } });
  assert.equal(injected.status, 400);
});

test('a solo round is judged, private and deletable', async () => {
  const [owner, other] = [await register('owner'), await register('other')];
  const judged = await call('POST', '/debates/judge', { token: owner, body: { topic: 'T', sideA: 'weak', sideB: 'strong' } });
  assert.equal(judged.body.debate.winner, 'Side B');
  const path = `/debates/${judged.body.debate.id}`;
  assert.equal((await call('GET', path, { token: other })).status, 404);
  assert.equal((await call('DELETE', path, { token: owner })).status, 200);
});

test('a friend room runs from code to verdict', async () => {
  const [host, guest, stranger] = [await register('host'), await register('guest'), await register('stranger')];
  const { body: room } = await call('POST', '/rooms', { token: host, body: { topic: 'T', numPoints: 1 } });
  const path = `/rooms/${room.code}`;

  assert.equal((await call('POST', `/rooms/${room.code.toLowerCase()}/join`, { token: guest })).body.side, 'B');
  assert.equal((await call('POST', `${path}/join`, { token: stranger })).status, 409);
  assert.equal((await call('GET', path, { token: stranger })).status, 404);

  await call('POST', `${path}/arguments`, { token: host, body: { arguments: ['strong point'] } });
  assert.ok(!JSON.stringify((await call('GET', path, { token: guest })).body).includes('strong point'));

  modelDown = true;
  await call('POST', `${path}/arguments`, { token: guest, body: { arguments: ['weak point'] } });
  await settle();
  assert.equal((await call('GET', path, { token: host })).body.status, 'failed');

  modelDown = false;
  await call('POST', `${path}/retry`, { token: guest });
  await settle();
  for (const token of [host, guest]) {
    const { body } = await call('GET', path, { token });
    assert.equal(body.status, 'done');
    assert.equal((await call('GET', `/debates/${body.debateId}`, { token })).body.winner, 'Side A');
  }
});
