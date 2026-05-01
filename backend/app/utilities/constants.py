import os


APP_NAME = os.getenv("APP_NAME", "Hackathon API")
APP_ENV = os.getenv("APP_ENV", "local")

DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173"

DEFAULT_PAGE_SIZE = 25
MAX_PAGE_SIZE = 100

ELASTIC_INDEX = os.getenv("ELASTIC_INDEX", "hackathon-records")
