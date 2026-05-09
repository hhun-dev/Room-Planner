class AppError(Exception):
    """Base for application domain errors."""

    status_code: int = 500
    detail: str = "내부 오류가 발생했습니다."


class EmailAlreadyExists(AppError):
    status_code = 409
    detail = "중복된 이메일입니다."


class InvalidCredentials(AppError):
    status_code = 401
    detail = "아이디 또는 비밀번호를 확인해주세요."


class AccountLocked(AppError):
    status_code = 423
    detail = "로그인 시도 횟수를 초과했습니다. 관리자에게 문의하세요."


class UnsupportedFileType(AppError):
    status_code = 400
    detail = "지원하지 않는 파일 형식입니다."


class EmptyDocument(AppError):
    status_code = 422
    detail = "문서를 처리할 수 없습니다."


class NotFoundError(AppError):
    status_code = 404
    detail = "찾을 수 없습니다."
