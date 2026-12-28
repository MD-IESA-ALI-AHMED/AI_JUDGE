import express from 'express';
import { randomInt } from 'crypto';
import auth from '../middleware/auth.js';
import Room from '../models/Room.js';
import Debate from '../models/Debate.js';
import { judgeDebate } from '../services/judge.js';

const router = express.Router();

// No 0/O or 1/I/L, so codes are easy to read out loud
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
const STALE_JUDGING_MS = 5 * 60 * 1000;

const sideOf = (room, userId) => {
  if (String(room.host) === userId) return 'A';
  if (String(room.guest) === userId) return 'B';
  return null;
};

// What a player may see. The opponent's arguments are never included.
const view = (room, userId) => {
  const side = sideOf(room, userId);
  const stale = room.status === 'judging' && Date.now() - room.judgingStartedAt > STALE_JUDGING_MS;
  return {
    code: room.code,
    topic: room.topic,
    numPoints: room.numPoints,
    status: stale ? 'failed' : room.status,
    side,
    hostName: room.hostName,
    guestName: room.guestName,
    submitted: { A: room.argumentsA.length > 0, B: room.argumentsB.length > 0 },
    debateId: side === 'A' ? room.hostDebate : room.guestDebate
  };
};

// Judge in the background; players poll the room for the result
async function judgeRoom(room) {
  try {
    const sideA = room.argumentsA.join(' ');
    const sideB = room.argumentsB.join(' ');
    const result = await judgeDebate(room.topic, sideA, sideB);
    const record = { topic: room.topic, sideA, sideB, ...result };
    const [hostDebate, guestDebate] = await Debate.create([
      { ...record, user: room.host },
      { ...record, user: room.guest }
    ]);
    await Room.updateOne({ _id: room._id }, { status: 'done', hostDebate: hostDebate._id, guestDebate: guestDebate._id });
  } catch (err) {
    console.error('Error judging room:', err.message);
    await Room.updateOne({ _id: room._id }, { status: 'failed' }).catch(e => console.error(e.message));
  }
}

// Atomic, so only one request can start judging a room
async function startJudging(filter) {
  const room = await Room.findOneAndUpdate(filter, { status: 'judging', judgingStartedAt: new Date() }, { returnDocument: 'after' });
  if (room) judgeRoom(room);
  return room;
}

const handle = fn => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Find a room the current user is playing in
const findOwnRoom = async (req, res) => {
  const room = await Room.findOne({ code: req.params.code.toUpperCase() });
  if (!room || !sideOf(room, req.user.id)) {
    res.status(404).json({ message: 'Room not found' });
    return null;
  }
  return room;
};

router.post('/', auth, handle(async (req, res) => {
  const topic = typeof req.body.topic === 'string' ? req.body.topic.trim() : '';
  const numPoints = Number(req.body.numPoints);
  if (!topic || topic.length > 300) {
    return res.status(400).json({ message: 'A topic of up to 300 characters is required' });
  }
  if (!Number.isInteger(numPoints) || numPoints < 1 || numPoints > 15) {
    return res.status(400).json({ message: 'Arguments per side must be between 1 and 15' });
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const room = await Room.create({ code: newCode(), topic, numPoints, host: req.user.id, hostName: req.user.username });
      return res.status(201).json(view(room, req.user.id));
    } catch (err) {
      if (err.code !== 11000) throw err; // 11000 = code already taken
    }
  }
  res.status(503).json({ message: 'Could not create a room, please try again' });
}));

router.post('/:code/join', auth, handle(async (req, res) => {
  const code = req.params.code.toUpperCase();
  const joined = await Room.findOneAndUpdate(
    { code, guest: null, host: { $ne: req.user.id } },
    { guest: req.user.id, guestName: req.user.username, status: 'writing' },
    { returnDocument: 'after' }
  );
  if (joined) return res.json(view(joined, req.user.id));

  const room = await Room.findOne({ code });
  if (!room) return res.status(404).json({ message: 'No room with that code' });
  if (sideOf(room, req.user.id)) return res.json(view(room, req.user.id)); // rejoining
  res.status(409).json({ message: 'That room is already full' });
}));

router.get('/:code', auth, handle(async (req, res) => {
  const room = await findOwnRoom(req, res);
  if (room) res.json(view(room, req.user.id));
}));

router.post('/:code/arguments', auth, handle(async (req, res) => {
  const room = await findOwnRoom(req, res);
  if (!room) return;

  const list = req.body.arguments;
  const valid = Array.isArray(list) && list.length === room.numPoints &&
    list.every(a => typeof a === 'string' && a.trim() && a.length <= 2000);
  if (!valid) {
    return res.status(400).json({ message: `Send exactly ${room.numPoints} arguments, each up to 2000 characters` });
  }

  const field = sideOf(room, req.user.id) === 'A' ? 'argumentsA' : 'argumentsB';
  const saved = await Room.findOneAndUpdate(
    { _id: room._id, status: 'writing', [field]: { $size: 0 } },
    { [field]: list.map(a => a.trim()) },
    { returnDocument: 'after' }
  );
  if (!saved) return res.status(409).json({ message: 'You cannot submit arguments right now' });

  const judging = await startJudging({
    _id: room._id, status: 'writing', 'argumentsA.0': { $exists: true }, 'argumentsB.0': { $exists: true }
  });
  res.json(view(judging || saved, req.user.id));
}));

router.post('/:code/retry', auth, handle(async (req, res) => {
  const room = await findOwnRoom(req, res);
  if (!room) return;

  const judging = await startJudging({
    _id: room._id,
    $or: [
      { status: 'failed' },
      { status: 'judging', judgingStartedAt: { $lt: new Date(Date.now() - STALE_JUDGING_MS) } }
    ]
  });
  res.json(view(judging || room, req.user.id));
}));

export default router;
