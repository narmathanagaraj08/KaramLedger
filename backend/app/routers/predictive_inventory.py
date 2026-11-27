"""
Module 19: Predictive Inventory & Reorder Intelligence API Router
Endpoints:
1. GET  /api/predictive-inventory/summary - Enterprise stock health KPIs & data quality notices
2. GET  /api/predictive-inventory/materials - Reorder intelligence matrix for all raw materials
3. GET  /api/predictive-inventory/material/{material_id} - Detailed consumption & ROP drilldown
4. GET  /api/predictive-inventory/alerts - Deduplicated low-stock & stockout-risk alerts
5. POST /api/predictive-inventory/simulate - Real-time ROP & safety stock simulator (in-memory)
"""

from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

from app.database import get_db
from app.models.models import User, RawMaterial
from app.auth.dependencies import require_roles
from app.services.predictive_inventory_service import (
    get_inventory_intelligence_summary,
    get_all_materials_inventory_intelligence,
    calculate_material_inventory_intelligence,
    get_deduplicated_inventory_alerts,
    simulate_reorder_point,
)

router = APIRouter(prefix="/api/predictive-inventory", tags=["Predictive Inventory & Reorder Intelligence"])

class ReorderSimulationRequest(BaseModel):
    material_id: str = Field(..., description="Target Raw Material ID")
    custom_safety_stock: Optional[float] = Field(None, description="Custom Safety Stock Buffer")
    custom_lead_time_days: Optional[int] = Field(None, description="Custom Supplier Lead Time in Days")
    custom_daily_consumption: Optional[float] = Field(None, description="Custom Average Daily Consumption")

@router.get("/summary")
def get_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Production Supervisor", "Accountant/Auditor")),
):
    """
    Returns enterprise-level inventory intelligence KPIs, counts of items below reorder point,
    critical stockout counts, and benchmark data quality indicators.
    """
    return get_inventory_intelligence_summary(db)

@router.get("/materials")
def get_all_materials(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Production Supervisor", "Accountant/Auditor")),
):
    """
    Returns the comprehensive reorder intelligence analysis for all tracked raw materials,
    including consumption velocity, lead times, safety stocks, reorder thresholds, and suggested orders.
    """
    return get_all_materials_inventory_intelligence(db)

@router.get("/material/{material_id}")
def get_single_material_intelligence(
    material_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Production Supervisor", "Accountant/Auditor")),
):
    """
    Returns detailed inventory intelligence and formula breakdown for a specific raw material.
    """
    material = db.query(RawMaterial).filter(RawMaterial.id == material_id).first()
    if not material:
        raise HTTPException(status_code=404, detail=f"Raw Material with ID '{material_id}' not found.")
    return calculate_material_inventory_intelligence(db, material)

@router.get("/alerts")
def get_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Production Supervisor", "Accountant/Auditor")),
):
    """
    Returns deduplicated stockout-risk, reorder-due, and low-stock alerts.
    """
    return get_deduplicated_inventory_alerts(db)

@router.post("/simulate")
def simulate_reorder(
    request: ReorderSimulationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Production Supervisor", "Accountant/Auditor")),
):
    """
    Real-time parameter simulation for Reorder Point, Safety Stock, and Lead Time.
    Purely in-memory: does NOT overwrite or mutate database balances.
    """
    return simulate_reorder_point(
        db=db,
        material_id=request.material_id,
        custom_safety_stock=request.custom_safety_stock,
        custom_lead_time_days=request.custom_lead_time_days,
        custom_daily_consumption=request.custom_daily_consumption,
    )
