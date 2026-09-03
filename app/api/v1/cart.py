from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user
from app.crud import cart as cart_crud
from app.crud import product as product_crud
from app.schemas.cart import CartItemCreate, CartItemUpdate, CartItemResponse
from app.models.user import User

router = APIRouter(prefix="/cart", tags=["Cart"])


@router.get("/", response_model=list[CartItemResponse])
async def get_my_cart(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items = await cart_crud.get_cart_items(db, current_user.id)
    return items


@router.post("/", response_model=CartItemResponse, status_code=status.HTTP_201_CREATED)
async def add_to_cart(
    item_in: CartItemCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    product = await product_crud.get_product(db, item_in.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if not product.is_active:
        raise HTTPException(status_code=400, detail="Product is not available")
    if product.stock < item_in.quantity:
        raise HTTPException(status_code=400, detail="Not enough stock")

    item = await cart_crud.add_to_cart(db, current_user.id, item_in)
    # Reload with product
    item = await cart_crud.get_cart_item(db, item.id, current_user.id)
    return item


@router.put("/{item_id}", response_model=CartItemResponse)
async def update_cart_item(
    item_id: int,
    item_in: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cart_item = await cart_crud.get_cart_item(db, item_id, current_user.id)
    if not cart_item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    product = cart_item.product
    if product.stock < item_in.quantity:
        raise HTTPException(status_code=400, detail="Not enough stock")

    updated = await cart_crud.update_cart_item(db, cart_item, item_in)
    return updated


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_from_cart(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cart_item = await cart_crud.get_cart_item(db, item_id, current_user.id)
    if not cart_item:
        raise HTTPException(status_code=404, detail="Cart item not found")
    await cart_crud.remove_from_cart(db, cart_item)


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
async def clear_cart(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await cart_crud.clear_cart(db, current_user.id)
