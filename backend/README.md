# Backend

FastAPI service intended for Vercel Services with Elastic as the deployed data/search service.

In production, Vercel mounts this service at `/backend` according to the root `vercel.json`.

## Run Locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Without Elastic env vars, local development uses in-memory sample records.

The Supabase Python SDK is installed in this backend environment. The SDK is
not yet connected to the application's storage or repositories. A separate
Python environment is not needed for repository code imported by FastAPI.

Supabase configuration in `data_layer/supabase/.env` is not automatically
loaded by the backend. When the SDK is wired up, provide `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` to the backend process (and configure the same
variables in Vercel for production). Do not commit `.env` files or secret keys.

## Elastic Environment

Use endpoint plus API key:

```text
ELASTICSEARCH_URL=https://your-elastic-endpoint
ELASTIC_API_KEY=your-elastic-api-key
ELASTIC_INDEX=hackathon-records
```

Or use Cloud ID plus API key:

```text
ELASTIC_CLOUD_ID=your-cloud-id
ELASTIC_API_KEY=your-elastic-api-key
ELASTIC_INDEX=hackathon-records
```

## Endpoints

Local:

- `GET /health`
- `POST /api/seed`
- `POST /api/records`
- `GET /api/records`
- `GET /api/search?q=sample`

On Vercel:

- `GET /backend/health`
- `POST /backend/api/seed`
- `POST /backend/api/records`
- `GET /backend/api/records`
- `GET /backend/api/search?q=sample`

## Docker

Docker is optional and only useful if the backend later moves to Cloud Run or another container host.

```bash
docker build -t hackathon-api .
docker run --rm -p 8000:8000 -e PORT=8000 hackathon-api
```
