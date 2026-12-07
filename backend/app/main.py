import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.db.session import engine, Base, async_session_factory
from backend.app.models import entities  # Ensures all models are registered on Base.metadata
from backend.app.api.v1.router import api_router
from backend.app.services.seed_data import seed_initial_data

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("cybershield")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Startup: Create tables in PostgreSQL/database if not existing
    logger.info("Initializing database tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        from sqlalchemy import text
        alter_statements = [
            "ALTER TABLE incidents ADD COLUMN assigned_to_id UUID REFERENCES users(id) ON DELETE SET NULL",
            "ALTER TABLE incidents ADD COLUMN resolution_category VARCHAR(100)",
            "ALTER TABLE incidents ADD COLUMN resolution_summary TEXT",
            "ALTER TABLE incidents ADD COLUMN actions_taken TEXT",
            "ALTER TABLE incidents ADD COLUMN resolved_at TIMESTAMP WITH TIME ZONE",
            "ALTER TABLE incidents ADD COLUMN resolved_by_id UUID REFERENCES users(id) ON DELETE SET NULL",
            "ALTER TABLE incidents ADD COLUMN false_positive_reason TEXT",
        ]
        for stmt in alter_statements:
            try:
                await conn.execute(text(stmt))
            except Exception:
                pass
    logger.info("Database tables initialized successfully.")

    # 2. Seed initial demo data (Alice & Bob & realistic incidents)
    if settings.AUTO_SEED:
        logger.info("Checking and seeding demo data...")
        async with async_session_factory() as session:
            await seed_initial_data(session)
        logger.info("Demo data check complete.")

    yield

    # 3. Shutdown
    logger.info("Shutting down database connections...")
    await engine.dispose()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="CyberShield AI — Cybersecurity Incident Copilot API with PostgreSQL Persistence",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global Exception Handler for uniform error structures
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error processing {request.method} {request.url}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "InternalServerError",
            "message": "An unexpected server error occurred. Please contact the SOC administrator.",
            "detail": str(exc) if settings.DEMO_MODE else None,
        },
    )


# Include API v1 Router
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/health", tags=["System"])
async def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "database": "postgresql",
        "demo_mode": settings.DEMO_MODE,
    }


@app.get("/", tags=["System"])
async def root():
    return {
        "message": f"Welcome to {settings.PROJECT_NAME} API",
        "documentation": "/docs",
        "health": "/health",
        "api_v1": settings.API_V1_STR,
    }
