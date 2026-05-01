# Backend

FastAPI service intended for Google Cloud Run.

## Run Locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Docker

```bash
docker build -t hackathon-api .
docker run --rm -p 8000:8000 -e PORT=8000 hackathon-api
```

## Environment

- `APP_NAME`: Display name for the service.
- `APP_ENV`: Environment label such as `local`, `staging`, or `production`.
- `ALLOWED_ORIGINS`: Comma-separated frontend origins allowed by CORS.

