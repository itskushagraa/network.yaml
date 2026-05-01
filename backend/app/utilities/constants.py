import os


APP_NAME = os.getenv("APP_NAME", "Local Branch API")
APP_ENV = os.getenv("APP_ENV", "local")

DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173"

DEFAULT_PAGE_SIZE = 25
MAX_PAGE_SIZE = 100

# Legacy index (for backward compatibility)
ELASTIC_INDEX = os.getenv("ELASTIC_INDEX", "hackathon-records")

# Local Branch indices
LOCAL_BRANCH_USERS_INDEX = os.getenv("LOCAL_BRANCH_USERS_INDEX", "local-branch-users-v2")
LOCAL_BRANCH_EVENTS_INDEX = os.getenv("LOCAL_BRANCH_EVENTS_INDEX", "local-branch-events")

USER_PROFILE_FIELDS = [
    "name",
    "role",
    "company",
    "education",
    "editor",
    "os",
    "first_programming_language",
    "country_of_origin",
]

# Search configuration
USER_SEARCH_FIELDS = [
    "name^3",
    "role^3",
    "company^2",
    "education^2",
    "editor^2",
    "os^2",
    "first_programming_language^2",
    "country_of_origin^2",
]
SEARCH_FUZZINESS = "AUTO"
