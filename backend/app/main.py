from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.config import settings
from app.database import engine, Base
from app.routers import (
    auth,
    master_data,
    production,
    orders,
    invoices,
    payments,
    inventory,
    purchases,
    reports,
    traceability,
    loss_intelligence,
    predictive_inventory,
    financial_intelligence,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensures all registered model tables (including new tables like CreditNote) exist on startup
    # without modifying or reseeding existing benchmark data
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="2.0.0",
    description="Order-to-Audit Management System for Packaged Snack Manufacturing. NIT Tiruchirappalli CDI Project.",
    lifespan=lifespan,
)

# CORS setup for Vite frontend (http://localhost:5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(auth.router)
app.include_router(master_data.router)
app.include_router(production.router)
app.include_router(orders.router)
app.include_router(invoices.router)
app.include_router(payments.router)
app.include_router(inventory.router)
app.include_router(purchases.router)
app.include_router(reports.router)
app.include_router(traceability.router)
app.include_router(loss_intelligence.router)
app.include_router(predictive_inventory.router)
app.include_router(financial_intelligence.router)

@app.get("/")
def root():
    return {
        "system": "KaramLedger ERP Backend",
        "tagline": "Every Gram Accounted. Every Batch Explained.",
        "institution": "Centre for Digital Infrastructure, NIT Tiruchirappalli",
        "status": "Operational",
        "version": "2.0.0",
        "docs_url": "/docs",
    }

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "database": "SQLite", "benchmark_aligned": True}
