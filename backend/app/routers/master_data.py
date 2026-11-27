from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.models import RawMaterial, Product, Customer, Salesman, Supplier, User
from app.schemas.schemas import (
    RawMaterialOut,
    ProductOut,
    CustomerOut,
    SalesmanOut,
    SupplierOut,
)
from app.auth.dependencies import get_current_user

router = APIRouter(prefix="/api", tags=["Master Data"])

@router.get("/raw-materials", response_model=List[RawMaterialOut])
def get_raw_materials(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(RawMaterial).all()

@router.get("/products", response_model=List[ProductOut])
def get_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Product).all()

@router.get("/customers", response_model=List[CustomerOut])
def get_customers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Customer).all()

@router.get("/salesmen", response_model=List[SalesmanOut])
def get_salesmen(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Salesman).all()

@router.get("/suppliers", response_model=List[SupplierOut])
def get_suppliers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Supplier).all()
