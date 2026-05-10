import logging
import json
import os
from datetime import datetime
from backend.config import settings

os.makedirs(os.path.dirname(settings.audit_log_path), exist_ok=True)

logging.basicConfig(
    filename=settings.audit_log_path,
    level=logging.INFO,
    format="%(message)s"
)
_logger = logging.getLogger("audit")


def log_event(action: str, metadata: dict = None):
    entry = {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "action": action,
        **(metadata or {})
    }
    _logger.info(json.dumps(entry))
