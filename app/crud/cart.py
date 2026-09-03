from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.cart import CartItem
from app.schemas.cart import CartItemCreate, CartItemUpdate


async def get_cart_items(db: AsyncSession, user_id: int) -> list[CartItem]:
    result = await db.execute(
        select(CartItem)
        .where(CartItem.user_id == user_id)
        .options(selectinload(CartItem.product))
    )
    return list(result.scalars().all())


async def get_cart_item(db: AsyncSession, cart_item_id: int, user_id: int) -> CartItem | None:
    result = await db.execute(
        select(CartItem)
        .where(CartItem.id == cart_item_id, CartItem.user_id == user_id)
        .options(selectinload(CartItem.product))
    )
    return result.scalar_one_or_none()


async def get_cart_item_by_product(db: AsyncSession, user_id: int, product_id: int) -> CartItem | None:
    result = await db.execute(
        select(CartItem).where(
            CartItem.user_id == user_id,
            CartItem.product_id == product_id
        )
    )
    return result.scalar_one_or_none()


async def add_to_cart(db: AsyncSession, user_id: int, item_in: CartItemCreate) -> CartItem:
    
    existing = await get_cart_item_by_product(db, user_id, item_in.product_id)
    if existing:
        existing.quantity += item_in.quantity
        await db.flush()
        await db.refresh(existing)
        return existing

    db_item = CartItem(
        user_id=user_id,
        product_id=item_in.product_id,
        quantity=item_in.quantity,
    )
    db.add(db_item)
    await db.flush()
    await db.refresh(db_item)
    return db_item


async def update_cart_item(db: AsyncSession, cart_item: CartItem, item_in: CartItemUpdate) -> CartItem:
    cart_item.quantity = item_in.quantity
    await db.flush()
    await db.refresh(cart_item)
    return cart_item


async def remove_from_cart(db: AsyncSession, cart_item: CartItem) -> None:
    await db.delete(cart_item)
    await db.flush()


async def clear_cart(db: AsyncSession, user_id: int) -> None:
    items = await get_cart_items(db, user_id)
    for item in items:
        await db.delete(item)
    await db.flush()
