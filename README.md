# Autonomous Returns & Refunds Agent

A local demo of return eligibility, policy retrieval with pgvector, AI explanations with Ollama, staff review, and mock refund processing. FastAPI applies the deadline and refund rules. The local model explains the decision using the policy clauses retrieved for the order.

## Where it runs

| Service | Local address |
| --- | --- |
| React via Vite | http://localhost:5173 or the URL Vite prints |
| FastAPI and Swagger | http://127.0.0.1:8000/docs |
| PostgreSQL with pgvector in Docker | 127.0.0.1:55432 |
| Ollama | http://127.0.0.1:11434 |

The demo runs on your computer. It uses local models and mock payments.

## Start on Windows

Install Python, Node.js, Docker Desktop, and Ollama. Start Docker Desktop and Ollama, then open PowerShell in the project root.

```powershell
docker compose up -d postgres
docker compose logs --tail 40 postgres
ollama pull nomic-embed-text
ollama pull qwen2.5:1.5b
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe embed_policies.py
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

Wait for PostgreSQL to finish initialization before running the embedding script. Docker runs `migrations/001_schema.sql` and `migrations/002_demo_data.sql` on an empty database volume. Run the virtual environment and dependency setup on first use. The explanation endpoint uses `qwen2.5:1.5b`. If you use the separate classification endpoint, check the model name in `classify_return` and pull that model too.

In a second PowerShell terminal from the project root:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

## Demo

1. Submit the USB-C charger return with “The charger stopped working.” On a freshly initialized database, the order is on day 40 of its 45-day window and moves to `awaiting_item`. Click **Explain decision** to see the deadline and defect guidance.
2. Submit the late test item to see `rejected_late`.
3. Submit the missing-date test item to see `needs_review`. In the support queue, save a delivery date between purchase and submission, then check the updated status.
4. In the fulfillment queue, mark an eligible item received and issue its mock refund. In the customer form, reopen the return and check its refund amount and payment reference.

Demo dates are relative to database initialization. Run the deadline examples on the day the database is seeded to reproduce the exact day counts.

## Fresh database verification

Use a separate Compose project in PowerShell to verify the setup on port 55433:

```powershell
$env:RETURNS_DB_PORT = '55433'
docker compose -p returns-agent-verify up -d postgres
docker compose -p returns-agent-verify logs --tail 40 postgres
```

After PostgreSQL is ready, run the following from the same terminal:

```powershell
$env:DATABASE_URL = 'postgresql://returns:returns@127.0.0.1:55433/returns'
.\.venv\Scripts\python.exe embed_policies.py
.\.venv\Scripts\python.exe -m uvicorn main:app --port 8001
```

Open http://127.0.0.1:8001/docs to test the verification backend. The default Vite proxy points to port 8000.

## Troubleshooting

- If Vite reports a connection refusal on port 8000, start FastAPI and check `GET /order-items` directly.
- If FastAPI cannot reach PostgreSQL, open Docker Desktop and check `docker compose ps` and the PostgreSQL logs.
- If the explanation returns 503, run `ollama list` and confirm `qwen2.5:1.5b` is installed. Test it directly with `ollama run qwen2.5:1.5b "Reply with one word: ready."`
