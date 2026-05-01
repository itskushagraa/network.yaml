# Backend

FastAPI service intended for Vercel Services.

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
