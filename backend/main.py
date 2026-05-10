from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import anonymise, summarise, completeness, classify, inspect, health

app = FastAPI(
    title="RegAI API",
    description="AI-powered regulatory workflow automation for CDSCO",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router,       prefix="/api")
app.include_router(anonymise.router,    prefix="/api")
app.include_router(summarise.router,    prefix="/api")
app.include_router(completeness.router, prefix="/api")
app.include_router(classify.router,     prefix="/api")
app.include_router(inspect.router,      prefix="/api")
