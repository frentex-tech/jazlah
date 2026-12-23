/**
 * The audit actions of the catalog (AuditLogWriter): every admin decision on a product
 * or change request, an admin's direct edit of a published JAZLA product, every
 * price change, and the dishes and cook options (KIT-API-1).
 */
export const CATALOG_AUDIT = {
  productApproved: { action: 'catalog.product.approved', entity: 'product' },
  productRejected: { action: 'catalog.product.rejected', entity: 'product' },
  productPublished: { action: 'catalog.product.published', entity: 'product' },
  productUpdated: { action: 'catalog.product.updated', entity: 'product' },
  priceChanged: { action: 'catalog.product.price_changed', entity: 'product' },
  cookingUpdated: {
    action: 'catalog.product.cooking_updated',
    entity: 'product',
  },
  dishCreated: { action: 'catalog.dish.created', entity: 'dish' },
  dishUpdated: { action: 'catalog.dish.updated', entity: 'dish' },
  changeRequestApproved: {
    action: 'catalog.change_request.approved',
    entity: 'product_change_request',
  },
  changeRequestRejected: {
    action: 'catalog.change_request.rejected',
    entity: 'product_change_request',
  },
} as const;
