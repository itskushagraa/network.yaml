# Application-wide constants
import os

# Environment
APP_NAME = os.getenv("APP_NAME", "Hackathon API")
APP_ENV = os.getenv("APP_ENV", "local")

# Storage
STORAGE_BACKEND = os.getenv("STORAGE_BACKEND", "memory").lower()

# CORS
DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173"

# API
API_PREFIX = "/api"
API_VERSION = "v1"

# Pagination
DEFAULT_PAGE_SIZE = 50
MAX_PAGE_SIZE = 100

# Timeouts
DEFAULT_TIMEOUT = 30