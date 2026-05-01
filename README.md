# Hackathon Starter Architecture

This repository is a deployable baseline for a hackathon project before the actual product idea is known.

## Structure

```text
.
├── assets/       # Shared static assets, design exports, mock data, screenshots
├── backend/      # FastAPI service, deployed to Vercel as a backend service
├── frontend/     # React app, deployed to Vercel as the web service
└── vercel.json   # Vercel Services routing for frontend + backend
```

## How The Deployment Fits Together

This template uses Vercel Services so the frontend and backend deploy together from one repository.

Vercel builds each service independently:

- `frontend/` is a Vite React app mounted at `/`.
- `backend/` is a FastAPI app mounted at `/backend`.

At request time, Vercel routes traffic by path:

```text
https://your-app.vercel.app/                 -> React frontend
https://your-app.vercel.app/backend/health   -> FastAPI backend
```

The frontend calls the backend with a relative URL:

```text
/backend/api/message
```

That avoids managing a separate API domain during the hackathon.

## Local Development

Backend:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

For local development, the frontend dev server proxies `/backend/*` to `http://localhost:8000`.

## Vercel Deployment

In Vercel:

1. Import the Git repository.
2. Choose the `Services` application preset.
3. Keep the root directory as the repository root.
4. Vercel should detect `frontend` and `backend` from `vercel.json`.
5. Deploy.

## Optional Docker Path

The backend still includes a `Dockerfile` in case the project later needs Cloud Run or another container platform. It is not needed for the default Vercel Services deployment.

## Useful Endpoints

Backend:

- `GET /backend/` returns service metadata on Vercel.
- `GET /backend/health` returns backend health on Vercel.
- `GET /backend/api/message` returns a sample payload for the frontend on Vercel.

Local backend without the Vercel route prefix:

- `GET /` returns service metadata.
- `GET /health` returns backend health.
- `GET /api/message` returns a sample payload for the frontend.
