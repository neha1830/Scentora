"""Run work in a background thread so HTTP responses aren't blocked."""

import logging
from threading import Thread

from flask import copy_current_request_context, current_app

logger = logging.getLogger(__name__)


def run_in_background(fn, *args, **kwargs) -> None:
    """Execute fn after the current request; requires an active Flask app context when called."""
    app = current_app._get_current_object()

    @copy_current_request_context
    def _wrapper():
        with app.app_context():
            try:
                fn(*args, **kwargs)
            except Exception:
                logger.exception("Background task failed: %s", fn.__name__)

    Thread(target=_wrapper, daemon=True).start()
