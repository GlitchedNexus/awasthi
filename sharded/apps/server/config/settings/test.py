"""Settings for the test suite: production-like, but fast and self-contained."""

from .base import *

DEBUG = False
SECRET_KEY = "test-only-secret-key"  # noqa: S105

# Fast hashing; real hashers are deliberately slow.
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

# A fixed test database name. Without it, Django derives the name from NAME,
# which pytest-django leaves set to "test_<db>" after a --reuse-db run; tools
# that run pytest several times in one process (mutmut) then get
# "test_test_<db>", and so on.
DATABASES["default"]["TEST"] = {"NAME": f"test_{DATABASES['default']['NAME']}"}
