"""Models for the users app, one module per model.

Django only discovers models imported here, so every new model module must be
re-exported below (and listed in ``__all__``).
"""

from users.models.user import EmailRequiredUserManager, User

__all__ = ["EmailRequiredUserManager", "User"]
