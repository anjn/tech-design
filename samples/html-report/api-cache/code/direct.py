async def get_product(product_id, db):
    return await db.fetch_product(product_id)
