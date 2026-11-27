"""
Module 18: Rupee Loss Waterfall & Production Loss Intelligence API Router
Endpoints:
1. GET /api/loss-intelligence/batch/{batch_number} - Comprehensive financial loss analysis & waterfall
2. GET /api/loss-intelligence/trends - Multi-batch comparison and cost trends
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional

from app.database import get_db
from app.models.models import User, BatchProduction
from app.services.loss_intelligence_service import (
    calculate_batch_loss_intelligence,
    get_historical_batch_loss_trends,
)
from app.auth.dependencies import require_roles

router = APIRouter(prefix="/api/loss-intelligence", tags=["Production Loss Intelligence & Waterfall"])

@router.get("/batch/{batch_number}")
def get_batch_loss_intelligence(
    batch_number: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Production Supervisor", "Accountant/Auditor")),
):
    """
    Returns financial variance intelligence, mathematical rupee loss waterfall,
    material price vs quantity breakdown, and yield dilution bridge for a production batch.
    """
    return calculate_batch_loss_intelligence(db, batch_number)

@router.get("/trends")
def get_loss_trends(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Production Supervisor", "Accountant/Auditor")),
):
    """
    Returns comparative trends across historical batches for management benchmarking.
    """
    return get_historical_batch_loss_trends(db)
