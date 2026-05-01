# Hackathon Starter Architecture

This repository is a deployable baseline for a hackathon project using Vercel, React, FastAPI, and Elastic.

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

The backend connects to Elastic when Elastic environment variables are configured. Elastic is the intended deployed data/search service for flexible JSON records.

```text
Browser -> Vercel React app -> Vercel FastAPI service -> Elastic
```

For local development without Elastic credentials, the backend uses in-memory sample records so the app still runs.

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
5. Add the environment variables below.
6. Deploy or redeploy.

Required app environment variables:

```text
APP_NAME=Merge Conflicts API
APP_ENV=production
```

Required Elastic environment variables:

```text
ELASTICSEARCH_URL=https://your-elastic-endpoint
ELASTIC_API_KEY=your-elastic-api-key
ELASTIC_INDEX=hackathon-records
```

Alternative Elastic connection:

```text
ELASTIC_CLOUD_ID=your-cloud-id
ELASTIC_API_KEY=your-elastic-api-key
ELASTIC_INDEX=hackathon-records
```

Use either `ELASTICSEARCH_URL` or `ELASTIC_CLOUD_ID`; you do not need both.

## Useful Endpoints

Backend on Vercel:

- `GET /backend/` returns service metadata.
- `GET /backend/health` returns backend and Elastic connection status.
- `GET /backend/api/message` returns a sample backend message.
- `POST /backend/api/seed` indexes generic sample records.
- `POST /backend/api/records` creates a flexible JSON record.
- `GET /backend/api/records` lists records.
- `GET /backend/api/search?q=sample` searches records through Elastic.

Local backend without the Vercel route prefix:

- `GET /health`
- `POST /api/seed`
- `POST /api/records`
- `GET /api/records`
- `GET /api/search?q=sample`

## Optional Docker Path

The backend still includes a `Dockerfile` in case the project later needs Cloud Run or another container platform. It is not needed for the default Vercel Services deployment.
