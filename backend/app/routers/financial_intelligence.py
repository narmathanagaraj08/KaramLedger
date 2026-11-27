"""
Module 20: Financial Intelligence & Profitability API Router
Endpoints:
1. GET /api/financial-intelligence/dashboard - Executive financial dashboard summary
2. GET /api/financial-intelligence/product-profitability - Product-wise gross contribution
3. GET /api/financial-intelligence/batch-profitability - Batch-wise profitability & realized status
4. GET /api/financial-intelligence/customer-profitability - Customer receivables & contribution
5. GET /api/financial-intelligence/monthly-trends - Monthly sales and cash collections
6. GET /api/financial-intelligence/gst-summary - Intra-state vs Inter-state GST liabilities
7. GET /api/financial-intelligence/export - Downloadable CSV financial reports
"""

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional

from app.database import get_db
from app.models.models import User
from app.auth.dependencies import require_roles, get_current_user
from app.services.financial_intelligence_service import (
    get_financial_dashboard_summary,
    get_product_profitability,
    get_batch_profitability,
    get_customer_profitability_and_receivables,
    get_monthly_financial_trends,
    get_gst_compliance_summary,
    generate_financial_csv_report,
)

router = APIRouter(prefix="/api/financial-intelligence", tags=["Financial Intelligence & Profitability"])

@router.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor")),
):
    """
    Returns executive financial dashboard metrics:
    Gross sales (ex-GST), CGST/SGST/IGST breakdown, total invoiced, cash collected,
    outstanding receivables, production cost, cost per good packet, and gross contribution.
    """
    return get_financial_dashboard_summary(db)

@router.get("/product-profitability")
def get_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor")),
):
    """
    Returns product-wise sales revenue, actual production cost of dispatched units,
    gross contribution, and contribution %.
    """
    return get_product_profitability(db)

@router.get("/batch-profitability")
def get_batches(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor", "Production Supervisor")),
):
    """
    Returns batch-wise production costs, realized sales on dispatched units,
    gross contribution, and unrealized inventory status for undispatched batches.
    Production Supervisor is authorized here to inspect manufacturing batch cost efficiency.
    """
    return get_batch_profitability(db)

@router.get("/customer-profitability")
def get_customers(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor")),
):
    """
    Returns customer-wise sales, payments received, accounts receivable,
    and traceable cost contribution. Does not label revenue as profit.
    """
    return get_customer_profitability_and_receivables(db)

@router.get("/monthly-trends")
def get_monthly(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor")),
):
    """
    Returns monthly invoiced sales, cash collections, GST liability, and outstanding receivables.
    """
    return get_monthly_financial_trends(db)

@router.get("/gst-summary")
def get_gst(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor")),
):
    """
    Returns statutory GST compliance summary: Intra-state vs Inter-state taxable turnover and tax dues.
    """
    return get_gst_compliance_summary(db)

@router.get("/export")
def export_csv(
    report_type: str = Query("monthly", pattern="^(monthly|gst|product|batch|customer|credit_note)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor")),
):
    """
    Exports financial intelligence data into standardized CSV format for audit compliance.
    Supported report_type: monthly, gst, product, batch, customer, credit_note.
    """
    csv_content = generate_financial_csv_report(db, report_type)
    filename = f"karamledger_financial_{report_type}_report.csv"
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
