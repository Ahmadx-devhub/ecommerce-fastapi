from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_admin_user
from app.crud import product as product_crud
from app.crud import category as category_crud
from app.schemas.product import ProductCreate, ProductUpdate, ProductResponse
from app.models.user import User

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("/", response_model=list[ProductResponse])
async def list_products(
    skip: int = 0,
    limit: int = 100,
    category_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    products = await product_crud.get_products(
        db, skip=skip, limit=limit, category_id=category_id
    )
    return products


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: int, db: AsyncSession = Depends(get_db)):
    product = await product_crud.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("/", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
async def create_product(
    product_in: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    # Check category exists
    category = await category_crud.get_category(db, product_in.category_id)
    if not category:
        raise HTTPException(status_code=400, detail="Category not found")
    product = await product_crud.create_product(db, product_in)
    return product


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: int,
    product_in: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    product = await product_crud.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if product_in.category_id is not None:
        category = await category_crud.get_category(db, product_in.category_id)
        if not category:
            raise HTTPException(status_code=400, detail="Category not found")

    updated = await product_crud.update_product(db, product, product_in)
    return updated


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    product = await product_crud.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    await product_crud.delete_product(db, product)
