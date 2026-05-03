class AppError(Exception):
    """Base for application domain errors."""

class EmailAlreadyExists(AppError):
    pass

class InvalidCredentials(AppError):
    pass

class UnsupportedFileType(AppError):
    pass

class EmptyDocument(AppError):
    pass

class AccountLocked(AppError):
    pass

