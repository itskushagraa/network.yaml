"""Logging configuration"""
import logging
import sys
from typing import Optional

from app.utilities.constants import APP_ENV


def setup_logging(level: Optional[str] = None) -> None:
    """Setup application logging"""
    if level is None:
        # Set log level based on environment
        level = "DEBUG" if APP_ENV == "local" else "INFO"

    # Configure root logger
    logging.basicConfig(
        level=getattr(logging, level.upper()),
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
        handlers=[
            logging.StreamHandler(sys.stdout)
        ]
    )

    # Reduce noise from third-party libraries
    logging.getLogger("elastic_transport").setLevel(logging.WARNING)
    logging.getLogger("urllib3").setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    """Get a logger instance"""
    return logging.getLogger(name)
