from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.core.exceptions import AppError
from app.core.logging import setup_logging
from app.routers import admin, auth, document, rag, rag_admin, users

setup_logging()
settings =  get_settings()

app = FastAPI(
    title="Room Planner API",
    description="My Room Planner RAG backend",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.exception_handler(AppError)
async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
    detail = str(exc) if str(exc) else exc.detail
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": detail},
    )


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(document.router)
app.include_router(rag.router)
app.include_router(rag_admin.router)
app.include_router(admin.router)

@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "Room Planner API"}

@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "OK"}
