from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.order import Order, OrderItem, OrderStatus
from app.models.cart import CartItem
from app.models.product import Product
from app.schemas.order import OrderCreate


async def get_orders(db: AsyncSession, user_id: int, skip: int = 0, limit: int = 50) -> list[Order]:
    result = await db.execute(
        select(Order)
        .where(Order.user_id == user_id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
        .offset(skip)
        .limit(limit)
        .order_by(Order.created_at.desc())
    )
    return list(result.scalars().all())


async def get_order(db: AsyncSession, order_id: int, user_id: int) -> Order | None:
    result = await db.execute(
        select(Order)
        .where(Order.id == order_id, Order.user_id == user_id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
    )
    return result.scalar_one_or_none()


async def create_order_from_cart(
    db: AsyncSession,
    user_id: int,
    order_in: OrderCreate,
    cart_items: list[CartItem],
) -> Order:
    if not cart_items:
        raise ValueError("Cart is empty")

    # Lock the cart first, then products in a consistent order. Refresh any
    # records that SQLAlchemy already loaded while the request was starting.
    locked = await db.execute(
        select(CartItem).where(CartItem.user_id == user_id)
        .order_by(CartItem.id).with_for_update().execution_options(populate_existing=True)
    )
    cart_items = list(locked.scalars())
    if not cart_items:
        raise ValueError("Cart is empty")
    product_rows = await db.execute(
        select(Product).where(Product.id.in_([item.product_id for item in cart_items]))
        .order_by(Product.id).with_for_update().execution_options(populate_existing=True)
    )
    products = {product.id: product for product in product_rows.scalars()}
    total_amount = 0.0
    order_items_data = []

    for item in cart_items:
        product = products.get(item.product_id)
        if product is None or item.quantity < 1:
            raise ValueError("Invalid cart item")
        if not product.is_active:
            raise ValueError(f"Product '{product.name}' is not available")
        if product.stock < item.quantity:
            raise ValueError(f"Not enough stock for '{product.name}'")

        total_amount += product.price * item.quantity
        order_items_data.append({
            "product_id": product.id,
            "quantity": item.quantity,
            "price": product.price,
        }) 
        product.stock -= item.quantity

    
    db_order = Order(
        user_id=user_id,
        total_amount=total_amount,
        shipping_address=order_in.shipping_address,
        status=OrderStatus.pending,
    )
    db.add(db_order)
    await db.flush()

    
    for item_data in order_items_data:
        order_item = OrderItem(order_id=db_order.id, **item_data)
        db.add(order_item)

    for item in cart_items:
        await db.delete(item)

    await db.flush()
    await db.refresh(db_order)
    return db_order
