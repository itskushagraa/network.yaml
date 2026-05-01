# Backend

FastAPI service intended for Vercel Services with Firestore as the production database.

In production, Vercel mounts this service at `/backend` according to the root `vercel.json`.

## Run Locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Local endpoints:

- `http://localhost:8000/health`
- `http://localhost:8000/api/message`

On Vercel:

- `/backend/health`
- `/backend/api/message`
- `/backend/api/items`

## Storage

Local development uses in-memory storage unless `STORAGE_BACKEND=firestore` is set.

For Firestore in Vercel, configure:

```text
STORAGE_BACKEND=firestore
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
```

The sample storage API stores flexible JSON documents in the `items` collection.

## Docker

Docker is optional and only useful if the backend later moves to Cloud Run or another container host.

```bash
docker build -t hackathon-api .
docker run --rm -p 8000:8000 -e PORT=8000 hackathon-api
```

## Environment

- `APP_NAME`: Display name for the service.
- `APP_ENV`: Environment label such as `local`, `staging`, or `production`.
- `ALLOWED_ORIGINS`: Comma-separated frontend origins allowed by CORS.
