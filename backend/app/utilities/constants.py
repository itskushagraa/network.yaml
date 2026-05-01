import os


APP_NAME = os.getenv("APP_NAME", "Local Branch API")
APP_ENV = os.getenv("APP_ENV", "local")

DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173"

DEFAULT_PAGE_SIZE = 25
MAX_PAGE_SIZE = 100

# Legacy index (for backward compatibility)
ELASTIC_INDEX = os.getenv("ELASTIC_INDEX", "hackathon-records")

# Local Branch indices
LOCAL_BRANCH_USERS_INDEX = os.getenv("LOCAL_BRANCH_USERS_INDEX", "local-branch-users")
LOCAL_BRANCH_EVENTS_INDEX = os.getenv("LOCAL_BRANCH_EVENTS_INDEX", "local-branch-events")

# Search configuration
USER_SEARCH_FIELDS = [
    "name^3",
    "role^3",
    "skills^4",
    "bio^2",
    "company",
    "location",
]
SEARCH_FUZZINESS = "AUTO"
