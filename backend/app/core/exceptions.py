class AppError(Exception):
    """Base for application domain errors."""

class EmailAlreadyExists(AppError):
    pass

class InvalidCredentials(AppError):
    pass

