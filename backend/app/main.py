from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import health, records, users, events, checkin, compare_users
from app.utilities.constants import APP_NAME, DEFAULT_ALLOWED_ORIGINS
from app.utilities.helpers import csv_env
from app.utilities.logging import setup_logging


ALLOWED_ORIGINS = csv_env("ALLOWED_ORIGINS", DEFAULT_ALLOWED_ORIGINS)

setup_logging()

app = FastAPI(title=APP_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(records.router)
app.include_router(users.router)
app.include_router(events.router)
app.include_router(checkin.router)
app.include_router(compare_users.router)
