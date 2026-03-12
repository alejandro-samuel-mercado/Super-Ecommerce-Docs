# API Reference

Complete reference for all backend API endpoints.

**Base URL**: `http://localhost:8000/api` (dev)

**Authentication**: Most endpoints require `Authorization: Bearer <JWT>` header

---

## Auth Endpoints

### POST `/auth/register`
Create new user account

**Public** (no auth required)

**Request**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepass123"
}
```

**Response** (201):
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "name": "John Doe", "email": "john@example.com", "role": { "name": "CLIENTE" } },
    "accessToken": "eyJhbGci...",
    "refreshToken": "refresh_token_here"
  }
}
```

---

### POST `/auth/login`
Authenticate user

**Public**

**Request**:
```json
{
  "email": "john@example.com",
  "password": "securepass123"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "user": { ...user_object },
    "accessToken": "eyJhbGci...",
    "refreshToken": "refresh_token_here"
  }
}
```

**Errors**:
- `401`: Invalid credentials
- `429`: Too many login attempts

---

### POST `/auth/refresh`
Get new access token using refresh token

**Public**

**Request**:
```json
{
  "refreshToken": "refresh_token_here"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "accessToken": "new_access_token"
  }
}
```

---

### GET `/auth/me`
Get current user profile

**Auth Required**

**Response** (200):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": { "name": "CLIENTE" },
    "points": 150
  }
}
```

---

## Product Endpoints

### GET `/products`
List all products

**Public**

**Query Params**:
- `search` (string): Search by name
- `categoryId` (number): Filter by category
- `minPrice`, `maxPrice` (number): Price range
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20)

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Nike Air Max",
      "description": "...",
      "basePrice": 150.00,
      "image": "https://...",
      "category": { "id": 2, "name": "Zapatillas" },
      "skus": [
        { "id": 10, "code": "NAM-RED-42", "color": "Rojo", "size": "42", "stock": 5, "price": 150.00 }
      ]
    }
  ],
  "pagination": { "page": 1, "totalPages": 10, "totalItems": 200 }
}
```

---

### GET `/products/:id`
Get single product with SKUs

**Public**

**Response** (200):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Nike Air Max",
    "description": "...",
    "basePrice": 150.00,
    "image": "https://...",
    "category": { ... },
    "skus": [ ... ],
    "comments": [ ... ]
  }
}
```

**Errors**:
- `404`: Product not found

---

### POST `/products`
Create new product

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "name": "New Product",
  "description": "Product description",
  "categoryId": 2,
  "basePrice": 99.99,
  "image": "https://cloudinary.com/..."
}
```

**Response** (201):
```json
{
  "success": true,
  "data": { ...created_product }
}
```

---

### PUT `/products/:id`
Update product

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**: Same as POST (partial updates allowed)

**Response** (200):
```json
{
  "success": true,
  "data": { ...updated_product }
}
```

---

### DELETE `/products/:id`
Delete product (cascades to SKUs)

**Auth Required**: ADMIN, SUPER_ADMIN

**Response** (200):
```json
{
  "success": true,
  "message": "Product deleted successfully"
}
```

---

## SKU Endpoints

### GET `/skus`
List SKUs with filters

**Public** (use for autocomplete/search)

**Query Params**:
- `barcode` (string): Search by barcode
- `productId` (number): Filter by product

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 10,
      "code": "NAM-RED-42",
      "barcode": "7799990000123",
      "price": 150.00,
      "stock": 5,
      "product": { "id": 1, "name": "Nike Air Max" },
      "variantOptions": [
        { "name": "Color", "value": "Rojo" },
        { "name": "Talle", "value": "42" }
      ]
    }
  ]
}
```

---

### POST `/skus`
Create SKU variant

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "productId": 1,
  "code": "NAM-BLU-43",
  "price": 150.00,
  "stock": 10,
  "variantOptions": [
    { "name": "Color", "value": "Azul" },
    { "name": "Talle", "value": "43" }
  ]
}
```

**Response** (201):
```json
{
  "success": true,
  "data": { ...created_sku }
}
```

---

## Sale Endpoints

### POST `/sales/checkout`
Create new sale (complete purchase)

**Auth Required** (or optionalProtect for guests)

**Request**:
```json
{
  "items": [
    { "skuId": 10, "quantity": 2 },
    { "skuId": 15, "quantity": 1 }
  ],
  "paymentType": "EFECTIVO",
  "deliveryType": "DOMICILIO",
  "shippingAddress": {
    "street": "Av. Principal 123",
    "city": "Buenos Aires",
    "state": "CABA",
    "zipCode": "1000"
  },
  "couponCode": "VERANO2026",
  "pointsToUse": 50
}
```

**Response** (201):
```json
{
  "success": true,
  "message": "Purchase successful",
  "data": {
    "id": 456,
    "userId": 1,
    "subtotal": 450.00,
    "discount": 45.00,
    "taxAmount": 40.50,
    "shippingCost": 15.00,
    "total": 460.50,
    "status": "PENDIENTE_PAGO",
    "paymentType": "EFECTIVO",
    "paymentLink": null,  // or Mercado Pago URL if online payment
    "items": [ ...sale_items ]
  }
}
```

**Errors**:
- `400`: Insufficient stock for SKU X
- `400`: Invalid coupon code  
- `400`: Insufficient points
- `422`: Validation errors (missing fields)

---

### GET `/sales/my-purchases`
Get current user's purchase history

**Auth Required**

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 456,
      "total": 460.50,
      "status": "PAGADA",
      "createdAt": "2026-02-17T20:00:00Z",
      "items": [ ... ]
    }
  ]
}
```

---

### GET `/sales`
Get all sales (admin view)

**Auth Required**: ADMIN, SUPER_ADMIN, EMPLEADO

**Query Params**:
- `status` (string): PENDIENTE, PAGADA, ENVIADA, COMPLETADA
- `sucursalId` (number): Filter by branch
- `startDate`, `endDate` (ISO date): Date range
- `page`, `limit`: Pagination

**Response** (200):
```json
{
  "success": true,
  "data": [ ...sales ],
  "pagination": { ... }
}
```

---

### GET `/sales/:id`
Get sale details

**Auth Required** (users can only see their own, staff can see all)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "id": 456,
    "user": { "name": "John Doe", "email": "john@example.com" },
    "items": [
      {
        "id": 1,
        "sku": { "product": { "name": "Nike Air Max" }, "code": "NAM-RED-42" },
        "quantity": 2,
        "unitPrice": 150.00,
        "subtotal": 300.00
      }
    ],
    "subtotal": 450.00,
    "discount": 45.00,
    "taxAmount": 40.50,
    "total": 460.50,
    "status": "PAGADA",
    "paymentType": "EFECTIVO",
    "deliveryType": "DOMICILIO",
    "shippingAddress": { ... }
  }
}
```

---

### PUT `/sales/:id`
Update sale status

**Auth Required**: ADMIN, SUPER_ADMIN, EMPLEADO

**Request**:
```json
{
  "status": "ENVIADA"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": { ...updated_sale }
}
```

---

## Cart Endpoints

### GET `/cart`
Get current user's cart

**Auth Required**

**Response** (200):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "items": [
      {
        "id": 1,
        "skuId": 10,
        "quantity": 2,
        "sku": { ...sku_details }
      }
    ]
  }
}
```

---

### POST `/cart`
Add item to cart

**Auth Required**

**Request**:
```json
{
  "skuId": 10,
  "quantity": 2
}
```

**Response** (201):
```json
{
  "success": true,
  "data": { ...updated_cart }
}
```

---

### DELETE `/cart/:itemId`
Remove item from cart

**Auth Required**

**Response** (200):
```json
{
  "success": true,
  "message": "Item removed from cart"
}
```

---

## Category Endpoints

### GET `/categories`
List all categories (hierarchical)

**Public**

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Calzado",
      "slug": "calzado",
      "children": [
        { "id": 2, "name": "Zapatillas", "slug": "zapatillas", "parentId": 1 }
      ]
    }
  ]
}
```

---

### POST `/categories`
Create category

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "name": "Accesorios",
  "slug": "accesorios",
  "parentId": null,  // or parent category ID
  "icon": "accessories"
}
```

---

## Coupon Endpoints

### POST `/coupons`
Create coupon

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "code": "VERANO2026",
  "type": "PERCENTAGE",  // or "FIXED"
  "value": 20,  // 20% off
  "minPurchase": 100,
  "maxUses": 1000,
  "maxUsesPerCustomer": 1,
  "expiresAt": "2026-03-31T23:59:59Z"
}
```

---

### POST `/coupons/validate`
Validate coupon code

**Auth Required**

**Request**:
```json
{
  "code": "VERANO2026",
  "subtotal": 500
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "valid": true,
    "discount": 100,  // Calculated discount
    "coupon": { ... }
  }
}
```

---

## Discount Endpoints

### GET `/discounts`
List active discounts

**Auth Required**: ADMIN, SUPER_ADMIN

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "20% off Nike products",
      "type": "PRODUCT",
      "scope": "PRODUCT",
      "targetId": 1,  // Product ID
      "discountType": "PERCENTAGE",
      "value": 20,
      "active": true,
      "startDate": "2026-02-01",
      "endDate": "2026-02-28"
    }
  ]
}
```

---

### POST `/discounts`
Create automatic discount

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "name": "20% off Electronics",
  "type": "CATEGORY",
  "targetId": 5,  // Category ID
  "discountType": "PERCENTAGE",
  "value": 20,
  "minQuantity": 1,
  "minAmount": 0,
  "active": true,
  "startDate": "2026-02-17",
  "endDate": "2026-03-17"
}
```

---

## Stock Transfer Endpoints

### GET `/stock-transfers`
List stock transfers

**Auth Required**: ADMIN, SUPER_ADMIN

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "originId": 1,
      "destinationId": 2,
      "status": "COMPLETADA",
      "items": [ ... ],
      "createdAt": "2026-02-17T10:00:00Z"
    }
  ]
}
```

---

### POST `/stock-transfers`
Create transfer

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "originId": 1,
  "destinationId": 2,
  "items": [
    { "skuId": 10, "quantity": 5 }
  ],
  "notes": "Transferencia de stock excedente"
}
```

---

## Purchase Endpoints (to Suppliers)

### POST `/purchases`
Create purchase order

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "supplierId": 3,
  "sucursalId": 1,
  "items": [
    { "skuId": 10, "quantity": 50, "costPrice": 75.00 }
  ],
  "notes": "Reposición semanal"
}
```

---

### PUT `/purchases/:id/receive`
Mark purchase as received (increments stock)

**Auth Required**: ADMIN, SUPER_ADMIN

**Response** (200):
```json
{
  "success": true,
  "message": "Purchase received, stock updated"
}
```

---

### GET `/admin/audit`
Retrieve system audit logs

**Auth Required**: ADMIN, SUPER_ADMIN

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "action": "UPDATE_CONFIG",
      "entityType": "CONFIG",
      "admin": { "name": "Super Admin", "email": "admin@store.com" },
      "changes": { "taxRate": { "old": 10.5, "new": 12.0 } },
      "ip": "192.168.1.1",
      "createdAt": "2026-02-17T21:00:00Z"
    }
  ]
}
```

---

## User Endpoints

### GET `/users`
List users

**Auth Required**: SUPER_ADMIN

**Query Params**:
- `roleId` (number): Filter by role

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": { "name": "CLIENTE" },
      "status": "ACTIVO"
    }
  ]
}
```
---

## Branch Endpoints

### GET `/branches`
List all store branches

**Public**

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Main Branch",
      "address": "Av. Corrientes 1234",
      "phone": "555-0100",
      "email": "main@store.com",
      "isMain": true
    }
  ]
}
```

---

### POST `/branches`
Create new branch

**Auth Required**: SUPER_ADMIN

**Request**:
```json
{
  "name": "North Branch",
  "address": "Av. Cabildo 500",
  "phone": "555-0200",
  "email": "north@store.com"
}
```

---

### GET `/branches/:id/users`
Get all staff assigned to a branch

**Auth Required**: SUPER_ADMIN

---

### POST `/branches/:id/users`
Assign a user to a branch

**Auth Required**: SUPER_ADMIN

**Request**:
```json
{
  "userId": 5
}
```

---

## Promo & Event Endpoints

### GET `/promos/events`
Get active promotional events (e.g., Black Friday)

**Auth Required**: ADMIN, SUPER_ADMIN, EMPLOYEE

---

### POST `/promos/events`
Create a promotional event

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "name": "Winter Sale",
  "description": "20% off all winter items",
  "startDate": "2026-06-01T00:00:00Z",
  "endDate": "2026-06-30T23:59:59Z",
  "active": true
}
```

---

### POST `/promos/discounts`
Create an advanced discount rule

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**:
```json
{
  "name": "Nike 20% Off",
  "type": "PERCENTAGE",
  "value": 20,
  "scope": "PRODUCT",
  "targetIds": [10, 11, 12],
  "stackable": false,
  "active": true,
  "priority": 1,
  "validFrom": "2026-03-01T00:00:00Z"
}
```

---

## Blog Endpoints

### GET `/blog`
List blog posts

**Public**

**Query Params**:
- `page`, `limit`: Pagination
- `tag` (string): Filter by tag
- `search` (string): Search in title/content

---

### GET `/blog/:slug`
Get post details by unique slug

**Public**

---

### POST `/blog`
Create new post

**Auth Required**: ADMIN, SUPER_ADMIN

---

## Chat & Messaging

### GET `/chat/conversations`
List open customer conversations

**Auth Required**: ADMIN, SUPER_ADMIN, EMPLOYEE

---

### GET `/chat/conversations/:id`
Get full message history for a conversation

**Auth Required**: ADMIN, SUPER_ADMIN, EMPLOYEE

---

### POST `/chat/conversations/:id/read`
Mark conversation as read by staff

**Auth Required**: ADMIN, SUPER_ADMIN, EMPLOYEE

---

## Notification Endpoints

### GET `/notifications`
Get notifications for the authenticated user

**Auth Required**

---

### PUT `/notifications/:id/read`
Mark specific notification as read

**Auth Required**

---

## Shipping Endpoints

### POST `/shipping/calculate-cost`
Calculate shipping cost based on location and weight

**Public**

**Request**:
```json
{
  "zipCode": "1000",
  "items": [{ "skuId": 10, "quantity": 1 }]
}
```

---

### GET `/shipping/available-zones`
Get zones available for delivery

**Public**

---

## System & Health

### GET `/system/status`
Check system health and database connectivity

**Public**

**Response**:
```json
{
  "success": true,
  "status": "UP",
  "database": "CONNECTED",
  "uptime": "24h 30m"
}
```

---

### POST `/system/report-error`
Report client-side error to the server logs

**Public** (Rate limited)

---

### GET `/system/alerts`
Get active system alerts (high load, low disk)

**Auth Required**: ADMIN, SUPER_ADMIN, EMPLOYEE

---

## Configuration Endpoints

### GET `/config`
Get store configuration

**Public** (used for tax rate, points settings, etc.)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "taxRate": 10.5,
    "enablePointsRedemption": true,
    "pointsConversionRate": 0.01,  // 1 point = $0.01
    "moneyPerPoint": 0.01
  }
}
```

---

### PUT `/config`
Update configuration

**Auth Required**: SUPER_ADMIN

**Request**: Partial updates allowed

---

## Upload Endpoints

### POST `/upload/image`
Upload image to Cloudinary

**Auth Required**: ADMIN, SUPER_ADMIN

**Request**: `multipart/form-data` with `image` file field

**Response** (200):
```json
{
  "success": true,
  "data": {
    "url": "https://res.cloudinary.com/..."
  }
}
```

---

## Report Endpoints

### GET `/reports/sales-summary`
Sales analytics

**Auth Required**: ADMIN, SUPER_ADMIN

**Query Params**:
- `startDate`, `endDate` (ISO date): Date range
- `groupBy` (string): "day", "week", "month"

**Response** (200):
```json
{
  "success": true,
  "data": {
    "totalSales": 125,
    "totalRevenue": 35000.00,
    "averageOrderValue": 280.00,
    "topProducts": [ ... ]
  }
}
```

---

### GET `/reports/low-stock`
Products below minimum stock threshold

**Auth Required**: ADMIN, SUPER_ADMIN

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "sku": { "id": 10, "code": "NAM-RED-42", "product": { "name": "Nike Air Max" } },
      "currentStock": 2,
      "minimumStock": 10
    }
  ]
}
```

---

## WebSocket Events (Socket.IO)

### Client → Server

**`join-branch`**: Join branch-specific room
```javascript
socket.emit('join-branch', sucursalId);
```

**`stock-updated`**: Notify stock change
```javascript
socket.emit('stock-updated', { skuId, sucursalId, newStock });
```

---

### Server → Client

**`stock-update`**: Real-time stock change notification
```javascript
socket.on('stock-update', (data) => {
  // data: { skuId, sucursalId, newStock }
  queryClient.invalidateQueries(['products']);
});
```

**`sale-notification`**: New sale alert
```javascript
socket.on('sale-notification', (sale) => {
  toast.success(`New sale: $${sale.total}`);
});
```

---

## Error Codes

| Code | Message | Meaning |
|------|---------|---------|
| 400 | Bad Request | Invalid input data |
| 401 | Unauthorized | Missing or invalid auth token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 422 | Validation Error | Request body validation failed |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |

---

## Rate Limits

- **Global**: 100 requests / 15 minutes
- **Auth endpoints**: 20 requests / 15 minutes
- **Checkout**: 10 requests / 15 minutes

---

**Next**: [Data Model](./06-data-model.md) | [Security](./07-authentication-and-security.md)
