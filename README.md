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

## Database

This template is set up for Firestore as the default real database.

For local development, the backend uses in-memory JSON storage by default so the app runs without Firebase credentials. In Vercel, set `STORAGE_BACKEND=firestore` and provide Firebase service account environment variables.

The API exposes generic JSON item endpoints so the team can start before the hackathon topic is known:

- `POST /backend/api/items`
- `GET /backend/api/items`
- `GET /backend/api/items/{item_id}`
- `DELETE /backend/api/items/{item_id}`

The Firestore collection name is currently `items`.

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

For Firestore-backed storage, add these Vercel environment variables:

```text
STORAGE_BACKEND=firestore
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
```

Create the Firebase service account key from Firebase or Google Cloud IAM. Keep it server-side only; do not expose it to the React frontend.

## Optional Docker Path

The backend still includes a `Dockerfile` in case the project later needs Cloud Run or another container platform. It is not needed for the default Vercel Services deployment.

## Useful Endpoints

Backend:

- `GET /backend/` returns service metadata on Vercel.
- `GET /backend/health` returns backend health on Vercel.
- `GET /backend/api/message` returns a sample payload for the frontend on Vercel.
- `GET /backend/api/items` returns sample JSON storage records on Vercel.

Local backend without the Vercel route prefix:

- `GET /` returns service metadata.
- `GET /health` returns backend health.
- `GET /api/message` returns a sample payload for the frontend.
