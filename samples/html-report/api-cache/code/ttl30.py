async def get_product(product_id, db, cache):
    key = f"product:{product_id}"
    product = await cache.get(key)
    if product is None:
        product = await db.fetch_product(product_id)
        await cache.set(key, product, ttl_seconds=30)
    return product
