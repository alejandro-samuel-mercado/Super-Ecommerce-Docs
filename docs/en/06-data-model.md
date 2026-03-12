# Data Model

Complete database schema and relationships.

---

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Sale : places
    User }o--|| Role : has
    User ||--o{ Comment : writes
    User ||--|| Cart : has
    
    Role ||--o{ User : "assigned to"
    
    Product ||--|{ SKU : "has variants"
    Product }o--|| Category : "belongs to"
    Product ||--o{ Comment : "has reviews"
    
    Category ||--o{ Category : "parent/child"
    Category ||--o{ Product : contains
    
    SKU ||--o{ VariantOption : "has attributes"
    SKU ||--o{ SaleItem : "sold in"
    SKU ||--o{ CartItem : "in cart"
    SKU ||--o{ BranchInventory : "stock at"
    SKU ||--o{ StockMovement : tracked
    SKU ||--o{ PurchaseItem : ordered
    SKU ||--o{ StockTransferItem : transferred
    
    Sale ||--|{ SaleItem : contains
    Sale }o--|| User : "customer"
    Sale }o--|| User : "employee"
    Sale }o--|| Sucursal : "sold at"
    Sale }o--|| Coupon : "used coupon"
    
    Cart ||--|{ CartItem : contains
    Cart }o--|| User : "belongs to"
    
    BranchInventory }o--|| SKU : tracks
    BranchInventory }o--|| Sucursal : "located at"
    
    StockMovement }o--|| SKU : affects
    StockMovement }o--|| Sucursal : "at branch"
    
    Purchase ||--|{ PurchaseItem : contains
    Purchase }o--|| Supplier : "from supplier"
    Purchase }o--|| Sucursal : "for branch"
    
    StockTransfer ||--|{ StockTransferItem : contains
    StockTransfer }o--|| Sucursal : "from (origin)"
    StockTransfer }o--|| Sucursal : "to (destination)"
    
    Coupon ||--o{ Sale : "used in"
    
    Discount }o--|| Event : "part of event"
```

---

## Core Tables

### User
User accounts (customers, employees, admins)

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment primary key |
| name | VARCHAR | Full name |
| email | VARCHAR UNIQUE | Email (login) |
| password | VARCHAR | Hashed (bcrypt) |
| roleId | INT FK | References `Role.id` |
| status | ENUM | ACTIVO, SUSPENDIDO, ELIMINADO |
| points | INT | Loyalty points balance |
| profileImage | VARCHAR | Cloudinary URL |
| dni, phone, address, city, state, country, zipCode | VARCHAR | Personal info |
| sucursalId | INT FK (nullable) | Assigned branch for employees |
| createdAt | TIMESTAMP | Account creation date |
| updatedAt | TIMESTAMP | Last update |

**Indexes**:
- `email` (unique)
- `roleId`
- `sucursalId`

---

### Role
RBAC roles

| Field | Type | Values |
|-------|------|--------|
| id | INT PK | Auto-increment |
| name | VARCHAR UNIQUE | SUPER_ADMIN, ADMIN, EMPLEADO, CLIENTE |
| description | TEXT | Role description |

**Seeded Roles**:
1. SUPER_ADMIN - Full access, bypasses all restrictions
2. ADMIN - Manage products, sales, inventory, reports
3. EMPLEADO -  POS access, view sales, limited inventory
4. CLIENTE - Public customer account

---

### Product
Base product entity (abstract, no direct stock)

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| name | VARCHAR | Product name |
| description | TEXT | Long description |
| basePrice | DECIMAL(10,2) | Base price (variants may override) |  
| image | VARCHAR | Main image URL |
| categoryId | INT FK | References `Category.id` |
| qr | VARCHAR UNIQUE | QR code for quick access |
| isActive | BOOLEAN | Visible in catalog |
| createdAt | TIMESTAMP | Creation date |
| updatedAt | TIMESTAMP | Last update |

**Indexes**:
- `categoryId`
- `qr` (unique, nullable)

---

### SKU
Stock Keeping Unit (actual sellable item - product variant)

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| code | VARCHAR UNIQUE | Internal code (e.g., "NAM-RED-42") |
| barcode | VARCHAR UNIQUE | EAN13 or internal barcode |
| barcodeType | ENUM | EAN13, INTERNO |
| productId | INT FK | References `Product.id` (CASCADE DELETE) |
| price | DECIMAL(10,2) | SKU-specific price (overrides basePrice) |
| stock | INT | **Deprecated** - Use `BranchInventory` instead |
| active | BOOLEAN | Available for sale |
| createdAt | TIMESTAMP | Creation date |
| updatedAt | TIMESTAMP | Last update |

**Indexes**:
- `code` (unique)
- `barcode` (unique)
- `productId`

**Note**: `stock` field exists for legacy compatibility but multi-branch stock is tracked in `BranchInventory`.

---

### VariantOption
Dynamic SKU attributes (color, size, RAM, etc.)

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| skuId | INT FK | References `SKU.id` (CASCADE DELETE) |
| name | VARCHAR | Attribute name (e.g., "Color", "Talle") |
| value | VARCHAR | Attribute value (e.g., "Rojo", "42") |

**Unique Constraint**: `(skuId, name)` - One value per attribute per SKU

**Example**:
```
SKU ID 10:
- { name: "Color", value: "Rojo" }
- { name: "Talle", value: "42" }
```

---

### Category
Hierarchical product categories

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| name | VARCHAR | Category name |
| slug | VARCHAR UNIQUE | URL-friendly slug |
| description | TEXT | Category description |
| icon | VARCHAR | Icon identifier |
| parentId | INT FK (nullable) | References `Category.id` (self-referencing) |
| createdAt | TIMESTAMP | Creation date |

**Tree Structure**:
```
Calzado (parentId: null)
  ├─ Zapatillas (parentId: 1)
  └─ Botas (parentId: 1)
Ropa (parentId: null)
  ├─ Remeras (parentId: 2)
  └─ Pantalones (parentId: 2)
```

---

## Inventory Tables

### BranchInventory
Stock per SKU per branch (multi-branch support)

| Field | Type | Description |
|-------|------|-------------|
| skuId | INT FK PK | References `SKU.id` |
| sucursalId | INT FK PK | References `Sucursal.id` |
| stock | INT | Current stock quantity |
| price | DECIMAL(10,2) (nullable) | Branch-specific price override |
| minimumStock | INT | Low stock alert threshold |

**Primary Key**: Composite `(skuId, sucursalId)`

**Example**:
```
SKU 10 at Branch 1: stock = 50
SKU 10 at Branch 2: stock = 30
```

---

### StockMovement
Immutable audit log for all inventory changes

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| skuId | INT FK | References `SKU.id` |
| sucursalId | INT FK | References `Sucursal.id` |
| quantity | INT | Quantity change (negative for outgoing) |
| type | ENUM | SALE, PURCHASE, TRANSFER_OUT, TRANSFER_IN, ADJUSTMENT |
| reason | VARCHAR | Description (e.g., "SALE-456", "Damaged goods") |
| userId | INT FK (nullable) | Who performed the action |
| createdAt | TIMESTAMP | Movement timestamp |

**Write-Once**: Never updated or deleted (audit trail)

**Example**:
```
Sale ID 456:
- { skuId: 10, quantity: -2, type: "SALE", reason: "SALE-456" }

Stock adjustment:
- { skuId: 15, quantity: 5, type: "ADJUSTMENT", reason: "Damaged items removed" }
```

---

### Sucursal (Branch/Location)
Physical store locations

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| name | VARCHAR | Branch name |
| address | VARCHAR | Street address |
| city, state, country | VARCHAR | Location |
| phone | VARCHAR | Contact phone |
| active | BOOLEAN | Operational status |

---

## Sales Tables

### Sale
Order header

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| userId | INT FK | References `User.id` (customer) |
| employeeId | INT FK (nullable) | References `User.id` (POS employee) |
| sucursalId | INT FK | References `Sucursal.id` |
| subtotal | DECIMAL(10,2) | Sum of item prices |
| discount | DECIMAL(10,2) | Total discount applied |
| taxAmount | DECIMAL(10,2) | Tax (calculated from config.taxRate) |
| shippingCost | DECIMAL(10,2) | Shipping fee |
| total | DECIMAL(10,2) | Final amount (subtotal - discount + tax + shipping) |
| status | ENUM | PENDIENTE_PAGO, PAGADA, ENVIADA, COMPLETADA, CANCELADA |
| paymentStatus | ENUM | PENDIENTE, PAGADA, RECHAZADO |
| paymentType | ENUM | EFECTIVO, DEBITO, TARJETA, TRANSFERENCIA, MERCADO_PAGO, PUNTOS |
| deliveryType | ENUM | LOCAL (pickup), DOMICILIO (delivery) |
| shippingAddress | JSON (nullable) | Delivery address object |
| couponId | INT FK (nullable) | References `Coupon.id` |
| pointsUsed | INT | Loyalty points redeemed |
| appliedDiscounts | JSON | Snapshot of discounts applied |
| paymentLink | VARCHAR (nullable) | Mercado Pago payment URL |
| createdAt | TIMESTAMP | Order creation time |
| updatedAt | TIMESTAMP | Last update |

**Indexes**:
- `userId`
- `employeeId`
- `sucursalId`
- `status`
- `createdAt`

---

### SaleItem
Order line items

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| saleId | INT FK | References `Sale.id` (CASCADE DELETE) |
| skuId | INT FK | References `SKU.id` |
| quantity | INT | Quantity purchased |
| unitPrice | DECIMAL(10,2) | Price at time of sale (immutable) |
| subtotal | DECIMAL(10,2) | unitPrice × quantity |

**Why store price**: Preserves historical pricing even if product price changes later.

---

## Purchasing Tables

### Supplier
Vendors/suppliers

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| name | VARCHAR | Supplier name |
| email, phone, address | VARCHAR | Contact info |
| active | BOOLEAN | Active supplier |

---

### Purchase
Purchase orders to suppliers

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| supplierId | INT FK | References `Supplier.id` |
| sucursalId | INT FK | Destination branch |
| totalCost | DECIMAL(10,2) | Total purchase cost |
| status | ENUM | PENDIENTE, RECIBIDA |
| notes | TEXT | PO notes |
| receivedAt | TIMESTAMP (nullable) | When PO was received |
| createdAt | TIMESTAMP | PO creation date |

---

### PurchaseItem
PO line items

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| purchaseId | INT FK | References `Purchase.id` (CASCADE DELETE) |
| skuId | INT FK | References `SKU.id` |
| quantity | INT | Quantity ordered |
| costPrice | DECIMAL(10,2) | Cost per unit (supplier price) |

---

## Transfer Tables

### StockTransfer
Inter-branch stock transfers

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| originId | INT FK | References `Sucursal.id` (source branch) |
| destinationId | INT FK | References `Sucursal.id` (target branch) |
| status | ENUM | PENDIENTE, COMPLETADA, CANCELADA |
| notes | TEXT | Transfer notes |
| createdBy | INT FK | References `User.id` |
| completedAt | TIMESTAMP (nullable) | When transfer was completed |
| createdAt | TIMESTAMP | Transfer creation date |

---

### StockTransferItem
Transfer line items

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| transferId | INT FK | References `StockTransfer.id` (CASCADE DELETE) |
| skuId | INT FK | References `SKU.id` |
| quantity | INT | Quantity transferred |

**Process**:
1. Create transfer → Status: PENDIENTE
2. Origin stock decremented immediately
3. Destination receives → Status: COMPLETADA
4. Destination stock incremented

---

## Promotion Tables

### Discount
Automatic discount rules

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| name | VARCHAR | Internal name |
| scope | ENUM | PRODUCT, CATEGORY, GLOBAL, PAYMENT_METHOD |
| targetId | INT (nullable) | Product/Category ID (if scope is PRODUCT/CATEGORY) |
| discountType | ENUM | PERCENTAGE, FIXED |
| value | DECIMAL(10,2) | Discount value (e.g., 20 for 20% or $20) |
| minQuantity | INT | Minimum quantity to qualify |
| minAmount | DECIMAL(10,2) | Minimum purchase amount |
| paymentType | ENUM (nullable) | Apply only for specific payment method |
| active | BOOLEAN | Discount enabled |
| startDate, endDate | DATE | Valid date range |
| eventId | INT FK (nullable) | References `Event.id` |

**Priority**: PRODUCT > CATEGORY > GLOBAL

---

### Coupon
Manual coupon codes

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| code | VARCHAR UNIQUE | Coupon code (e.g., "VERANO2026") |
| type | ENUM | PERCENTAGE, FIXED |
| value | DECIMAL(10,2) | Discount value |
| minPurchase | DECIMAL(10,2) | Minimum purchase requirement |
| maxUses | INT | Total usage limit |
| maxUsesPerCustomer | INT | Per-customer limit |
| usedCount | INT | Times used so far |
| active | BOOLEAN | Coupon active |
| expiresAt | TIMESTAMP | Expiration date |

---

### Event
Promotional events (e.g., Black Friday)

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| name | VARCHAR | Event name |
| description | TEXT | Event description |
| startDate, endDate | DATE | Event duration |
| active | BOOLEAN | Event active |

**Relationship**: `Discount.eventId` → Groups discounts under an event

---

## Supporting Tables

### Cart
Shopping cart (persistent for logged-in users)

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| userId | INT FK UNIQUE | References `User.id` (1:1 relationship) |
| updatedAt | TIMESTAMP | Last cart update |

---

### CartItem
Cart line items

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| cartId | INT FK | References `Cart.id` (CASCADE DELETE) |
| skuId | INT FK | References `SKU.id` |
| quantity | INT | Quantity in cart |

**Unique Constraint**: `(cartId, skuId)` - One entry per SKU per cart

---

### Comment
Product reviews

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| userId | INT FK | References `User.id` |
| productId | INT FK | References `Product.id` (CASCADE DELETE) |
| rating | INT | 1-5 stars |
| comment | TEXT | Review text |
| createdAt | TIMESTAMP | Comment date |

---

### StoreConfig
Global system configuration (singleton table)

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Always 1 (single row) |
| taxRate | DECIMAL(5,2) | Tax percentage (e.g., 10.5) |
| enablePointsRedemption | BOOLEAN | Allow points usage |
| pointsConversionRate | DECIMAL(5,3) | How many points = $1 |
| moneyPerPoint | DECIMAL(5,3) | How much $1 = points earned |
| minStockAlert | INT | Global low stock threshold |

---

---

### AuditLog
Centralized administrative audit trail

| Field | Type | Description |
|-------|------|-------------|
| id | INT PK | Auto-increment |
| action | VARCHAR | Action name (e.g., "CREATE_COUPON") |
| entityType | VARCHAR | Entity affected (PRODUCT, USER, etc.) |
| entityId | VARCHAR | ID of the affected record |
| adminId | INT FK | References `User.id` |
| changes | JSON | Technical diff of the modification |
| ip | VARCHAR | Requester IP address |
| userAgent | TEXT | Browser/Client details |
| createdAt | TIMESTAMP | Creation date (immutable) |

---

## Migrations

Migrations managed by Prisma:

```bash
# Create migration
npx prisma migrate dev --name add_stock_reservation

# Apply to production
npx prisma migrate deploy

# View migration history
npx prisma migrate statuslist
```

**Migration Files**: `/prisma/migrations/`

---

**Next**: [Security](./07-authentication-and-security.md) | [Flows](./08-flows-and-sequence-diagrams.md)
