"""Settings for the test suite: production-like, but fast and self-contained."""

from .base import *

DEBUG = False
SECRET_KEY = "test-only-secret-key"  # noqa: S105

# Fast hashing; real hashers are deliberately slow.
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
