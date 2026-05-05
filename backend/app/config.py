from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # TODO: model_config — env_file, case_sensitive, extra
    # TODO: 필드 (chat 스펙 참조)
    # TODO: @property cors_origins
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    database_url: str
    
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = Field(default=30, gt=0, lt=1440)

    openai_api_key: str
    gemini_api_key: str
    cohere_api_key: str | None = None

    embedding_model: str = "text-embedding-3-small"
    embedding_dim: int = 1536

    frontend_origin: str = "http://localhost:5173"
    log_level: str = "DEBUG"

    chunk_size_tokens: int = 800
    chunk_overlap_tokens: int = 120
    retrieval_top_k: int = 20
    rerank_top_n: int = 5

    # RAG 응답 생성용 시스템 프롬프트. {context} 자리표시자가 LLM 호출 시점에 retrieved chunks 로 치환된다.
    # 코드에 박지 않고 .env 로 분리해 PR 등 git history 에 prompt 텍스트가 노출되지 않도록 한다.
    system_prompt: str

    @property
    def cors_origin(self) -> list[str]:
        return [o.strip() for o in self.frontend_origin.split(",") if o.strip()]
    pass


@lru_cache
def get_settings() -> Settings:
    # TODO: Settings 인스턴스 반환
    return Settings()
