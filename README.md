# AI Debate Judge

Type in both sides of a debate and a fine-tuned Llama 3 8B model scores each one out of 10, names a winner and saves the round to your account. Argue both sides on one screen, or play a friend with a room code.

![Verdict screen](frontend/public/shots/verdict-light.jpg)

## Features

- **Solo round:** both sides on one screen, turns alternating, with an optional clock per side
- **Play a friend:** one player opens a room and shares a 6-character code; arguments stay hidden until both have submitted
- **Verdict:** a score for each side, the winner, a reason and a suggestion
- **History:** every judged round is saved, and can be reopened or deleted
- Light and dark themes, and a landing page with an interactive 3D balance

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>React + Vite<br/>:5173"] -- "REST + JWT" --> S["API<br/>Node + Express<br/>:5000"]
    S -- Mongoose --> D[("MongoDB<br/>users, debates, rooms")]
    S -- "POST /evaluate" --> T["Cloudflare tunnel"]
    T --> M["Model server<br/>FastAPI on a Colab T4<br/>Llama 3 8B + LoRA adapter"]
```

The model needs an NVIDIA GPU, so it runs in Google Colab and the backend reaches it through a temporary public address. The web app and database run on your machine.

### How a round is judged

1. The browser sends the motion and both sides to the backend.
2. The backend calls the model server once for each side with `{ "arguments": "...", "topic": "..." }`.
3. The model writes a score, a quality tier and a critique. The server returns `{ "score", "justification", "improvements" }`.
4. The higher score wins, and the round is saved to MongoDB.

### Friend rooms

```mermaid
stateDiagram-v2
    [*] --> waiting: host opens a room
    waiting --> writing: friend joins with the code
    writing --> judging: both sides submitted
    judging --> done: verdict saved for both players
    judging --> failed: model unreachable
    failed --> judging: Try again
```

The browser polls the room every 2.5 seconds. Rooms expire after 24 hours; the saved rounds remain.

### Project layout

```
├── backend/
│   ├── server.js            # entry point
│   ├── routes/              # auth, debates, rooms
│   ├── services/judge.js    # calls the model for solo and friend rounds
│   ├── models/              # User, Debate, Room
│   ├── controllers/         # auth logic
│   └── middleware/          # JWT check
├── frontend/
│   ├── src/pages/           # Landing, Login, Signup, Dashboard, NewDebate,
│   │                        # DebateDetails, Friends, Room
│   ├── src/components/      # Balance (3D), Tour, Timer, shared UI
│   ├── src/api/api.js       # API client
│   └── public/shots/        # screenshots used on the landing page
├── Run_Model.ipynb          # serves the model from Colab
├── Fine_Tuning.ipynb        # training
└── README_MODEL.md          # model and training details
```

## Setup

### What you need

- Node.js 18 or newer
- MongoDB running locally (or a connection string)
- A Google account for Colab
- A Hugging Face token whose account has been granted access to [Meta Llama 3 8B Instruct](https://huggingface.co/meta-llama/Meta-Llama-3-8B-Instruct)
- Optional: VS Code with the Google Colab extension, to run the notebook from the editor

### 1. Install

```bash
git clone https://github.com/MD-IESA-ALI-AHMED/AI_JUDGE.git
cd AI_JUDGE
(cd backend && npm install)
(cd frontend && npm install)
```

### 2. Configure

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

| File | Variable | What it is |
|---|---|---|
| `backend/.env` | `PORT` | API port, default `5000` |
| | `MONGODB_URI` | Default `mongodb://127.0.0.1:27017/ai-debate-judge` |
| | `JWT_SECRET` | A long random string; generate one with `openssl rand -hex 32` |
| | `MODEL_URL` | The model address from step 3, ending in `/evaluate` |
| `frontend/.env` | `VITE_API_BASE` | Default `http://localhost:5000/api` |

Always set `JWT_SECRET`. Without it the backend falls back to a value that is public in the source code.

### 3. Start the model

1. Open `Run_Model.ipynb` in Colab, or in VS Code with a Colab kernel.
2. Select a **T4 GPU** runtime. In VS Code, then pick **Python 3 (ipykernel)**.
3. Run the cells in order. Enter your Hugging Face token when asked. The first start downloads the model and takes several minutes.
4. The last cell prints `MODEL_URL=https://....trycloudflare.com/evaluate`. Put that line in `backend/.env`.

The address changes every time you restart the runtime, so update `.env` and restart the backend when it does. A pip warning about `huggingface-hub` during install is harmless.

### 4. Run the app

```bash
sudo systemctl start mongod    # Linux; start MongoDB however your system does it
```

In one terminal:

```bash
cd backend && npm run dev
```

In another:

```bash
cd frontend && npm run dev
```

Open http://localhost:5173.

### Playing a friend

To try it on one computer, log in as one user in a normal window and another in a private window.

For a friend on the same Wi-Fi:

1. Find your IP address (`hostname -I` on Linux).
2. Set `VITE_API_BASE=http://YOUR-IP:5000/api` in `frontend/.env`.
3. Start the frontend with `npm run dev -- --host`.
4. Your friend opens `http://YOUR-IP:5173`.

A friend on another network needs the app to be deployed.

## API

All `debates` and `rooms` routes, and `/api/auth/me`, need an `Authorization: Bearer <token>` header.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| POST | `/api/debates/judge` | Judge a solo round |
| GET | `/api/debates/history` | Your rounds |
| GET, DELETE | `/api/debates/:id` | Open or delete a round |
| POST | `/api/rooms` | Open a room |
| POST | `/api/rooms/:code/join` | Join a room |
| GET | `/api/rooms/:code` | Room status |
| POST | `/api/rooms/:code/arguments` | Submit your side |
| POST | `/api/rooms/:code/retry` | Judge again after a failure |

## Limitations

- The score reflects how persuasive the writing is. It does not check facts.
- The critique is one of three fixed sentences, one per quality tier, because that is what the training data contained. The improvement tips are also fixed per tier.
- Each side is scored separately and presented to the model as "Pro".
- The Colab address is public while it runs, and Colab's free tier restricts serving web traffic. Use it for testing, not hosting.
- `/api/problems` and `/api/submissions` are unused in-memory demo routes without authentication. Remove them before deploying.
- The backend prints `MONGODB_URI` at startup. Remove that log line before using a URI with a password.

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Error evaluating arguments" or a room stuck on "Try again" | Check the Colab cells are still running and `MODEL_URL` is current, then restart the backend |
| Backend exits at startup | Check MongoDB is running |
| 401 or "Token is not valid" | Log out and log in again |
| Llama download fails in Colab | Check your Hugging Face account has access to Llama 3 |

## Model

Llama 3 8B Instruct with a QLoRA adapter trained on the IBM Argument Quality Ranking 30k dataset. See [README_MODEL.md](README_MODEL.md).

## License

MIT for the code. The model is subject to the Meta Llama 3 Community License.
