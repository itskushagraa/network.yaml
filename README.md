# Hackathon Starter Architecture

This repository is a deployable baseline for a hackathon project before the actual product idea is known.

## Structure

```text
.
├── assets/       # Shared static assets, design exports, mock data, screenshots
├── backend/      # FastAPI service, packaged as a Docker container for Cloud Run
└── frontend/     # React app, deployed to Vercel
```

## How The Deployment Fits Together

The frontend and backend deploy separately.

Vercel hosts the React app as static files. During deployment, Vercel builds `frontend/` with Vite and serves the compiled files from its edge/static hosting layer.

Google Cloud Run hosts the backend as a container. The `backend/Dockerfile` builds a small Python image, installs FastAPI dependencies, and starts Uvicorn. Cloud Run injects a `PORT` environment variable, routes HTTPS traffic to the container, and scales instances up or down depending on traffic.

The connection between them is just HTTP:

```text
Browser -> Vercel React app -> Cloud Run FastAPI URL
```

The frontend reads `VITE_API_BASE_URL` at build time. For local development this can be `http://localhost:8000`. In Vercel, set it to the Cloud Run service URL, for example `https://your-api-abc123-uc.a.run.app`.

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
cp .env.example .env.local
npm run dev
```

Open `http://localhost:5173`.

## Backend Deployment: Cloud Run

From the repository root:

```bash
gcloud run deploy hackathon-api \
  --source backend \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars ALLOWED_ORIGINS=https://your-vercel-app.vercel.app
```

Cloud Run will build the Docker image and deploy the service. After deployment, copy the service URL.

## Frontend Deployment: Vercel

In Vercel:

1. Import the Git repository.
2. Set the project root directory to `frontend`.
3. Set `VITE_API_BASE_URL` to your Cloud Run service URL.
4. Deploy.

If you change the Cloud Run URL later, update the Vercel environment variable and redeploy the frontend.

## Useful Endpoints

Backend:

- `GET /` returns service metadata.
- `GET /health` returns backend health.
- `GET /api/message` returns a sample payload for the frontend.

