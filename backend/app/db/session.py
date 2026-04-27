from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import get_settings

_settings = get_settings()

engine = create_async_engine(
    _settings.database_url,
    echo=_settings.log_level.upper() == "DEBUG",
    pool_pre_ping=True,
    connect_args={"statement_cache_size": 0}, # Supabase transaction pooler 호환
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)