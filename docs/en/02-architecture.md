# Architecture

## Table of Contents
- [System Architecture](#system-architecture)
- [Backend Layers](#backend-layers)
- [Frontend Architecture](#frontend-architecture)
- [Database Design](#database-design)
- [Communication](#communication)

---

## System Architecture

### High-Level Overview

```mermaid
flowchart TB
    Admin[Admin Panel - Next.js:3000]
    Web[Customer Web - Next.js:3001]
    API[Express API:8000]
    DB[(PostgreSQL)]
    
    Admin <-->|REST + WebSocket| API
    Web <-->|REST + WebSocket| API
    API <--> DB
    API --> Cloudinary[Cloudinary Images]
    API --> MP[Mercado Pago]
```

**Core Principles:**
1. Layered architecture (Routes → Middleware → Controllers → Services → Prisma → DB)
2. Stateless API (JWT auth, no sessions)
3. ACID transactions for multi-step operations
4. Fail-fast validation at middleware level

---

## Backend Layers

### 1. Routes Layer
**Purpose**: Map HTTP endpoints to controller methods

**Example** (`sale.routes.js`):
```javascript
router.post('/checkout', protect, checkoutLimiter, [
  body('items').isArray({ min: 1 }),
  body('paymentType').isIn(['EFECTIVO', 'TARJETA', 'MERCADO_PAGO']),
  validateRequest
], SaleController.create);
```

**All 27 Route Files**:
- `auth.routes.js` - Login, register, refresh token
- `sale.routes.js` - Checkout, order history
- `product.routes.js` - CRUD products
- `sku.routes.js` - Manage variants
- `category.routes.js` - Product categories
- `user.routes.js` - User management
- `cart.routes.js` - Shopping cart
- `coupon.routes.js` - Discount coupons
- `discount.routes.js` - Automatic discounts
- `purchase.routes.js` - Purchase orders to suppliers
- `stock-transfer.routes.js` - Inter-branch transfers
- `sucursal.routes.js` - Branch management
- `supplier.routes.js` - Supplier CRUD
- `shipping.routes.js` - Shipping zones
- `payment.routes.js` - Payment webhook & status
- `report.routes.js` - Analytics & reports
- `config.routes.js` - System configuration
- `notification.routes.js` - In-app notifications
- `comment.routes.js` - Product reviews
- `upload.routes.js` - Image uploads
- `admin.routes.js` - Admin-only operations
- `admin-stock.routes.js` - Stock adjustments
- `transfer.routes.js` - (deprecated, use stock-transfer)
- `chat.routes.js` - Customer support chat
- `auto-response.routes.js` - Chatbot automation
- `promo.routes.js` - Promotional events
- ` system.routes.js` - System health & maintenance

---

### 2. Middleware Pipeline

**Execution Order** (from `app.js`):
```javascript
app.use(helmet());              // 1. Security headers
app.use(cors({...}));           // 2. CORS validation  
app.use(express.json());        // 3. JSON parsing
app.use('/api', apiLimiter);    // 4. Rate limit (100 req/15min)
// Route-specific middleware applied inline
```

**Key Middleware**:

**`protect` (Authentication)**:
```javascript
// Extract JWT → Verify → Load user from DB → Attach to req.user
const protect = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  const decoded = AuthUtils.verifyAccessToken(token);
  req.user = await prisma.user.findUnique({ 
    where: { id: decoded.id }, 
    include: { role: true } 
  });
  if (!req.user || req.user.status !== 'ACTIVO') {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  next();
};
```

**`restrictTo` (Authorization)**:
```javascript
const restrictTo = (...roles) => (req, res, next) => {
  if (req.user.role.name === 'SUPER_ADMIN') return next(); // Bypass
  if (!roles.includes(req.user.role.name)) {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }
  next();
};
```

**Layer Responsibilities**:

1.  **Routes**: Define API endpoints and map to controllers.
2.  **Middleware**: Execute before controllers (authentication, Zero-Trust validation, rate limiting).
3.  **Controllers**: Handle HTTP request/response, call services.
4.  **Services**: Contain pure business logic and orchestrate database operations.
5.  **Prisma**: Query builder and database abstraction ensuring transaction atomicity.

**Zero-Trust Security & Strategy Pattern Flow (Checkout Example)**:
```
POST /api/sales/checkout
  ↓
1. Route: sale.routes.js → maps to SaleController.create
  ↓
2. Middleware: 
   - protect → validates JWT token
   - (Zero-Trust Validation) → Only accepts product IDs & quantities. Re-calculates total prices directly from DB. Never trusts frontend amounts.
  ↓
3. Controller: SaleController.create()
   - Calls SaleService.createSale()
  ↓
4. Service (Immutability): SaleService.createSale()
   - Snapshot of current prices is taken
   - Branch physical stock is validated
   - Factory Pattern (PaymentFactory) is engaged (e.g. MercadoPagoStrategy vs StripeStrategy)
   - Prisma transaction starts
  ↓
5. Controller: Returns Payment Link / Success to Client
```

---

### Asynchronous Settlement (Webhooks)

To handle external payment platform notifications properly, the API exposes public signed endpoints that dynamically resolve pending orders.
```
POST /api/payment/webhook (Async IPN)
  ↓
1. Validate Signature (Prevent spoofing)
2. Retrieve internal Sale ID based on external reference
3. If Approved → Mark Sale as "PAGADA"
4. If Rejected/Timeout → Release reserved stock automatically via Cron Job
```

### 3. Controller Layer

**Responsibility**: Handle HTTP, delegate business logic to services

**Pattern**:
```javascript
class SaleController {
  async create(req, res, next) {
    try {
      const userId = req.user.id;
      const saleData = req.body;
      
      // Call service (business logic)
      const sale = await SaleService.createSale(userId, saleData);
      
      // Format response
      res.status(201).json({ success: true, data: sale });
    } catch (error) {
      // Handle known errors
      if (error.message.includes('stock')) {
        return res.status(400).json({ success: false, message: error.message });
      }
      next(error); // Unknown errors → global handler
    }
  }
}
```

**Controllers** (27 total): Match 1:1 with route files

---

### 4. Service Layer

**Responsibility**: ALL business logic

**Key Services**:
- `sale.service.js` - Core sale creation logic (400+ lines)
- `discount.service.js` - Discount calculation engine
- `coupon.service.js` - Coupon validation & redemption
- `shipping.service.js` - Shipping cost calculation
- `product.service.js` - Product CRUD with images
- `stock.service.js` - Inventory management
- `auth.service.js` - JWT generation & password hashing
- `payment.adapter.js` - Mercado Pago integration

**Example** (Sale Service - Simplified):
```javascript
class SaleService {
  async createSale(userId, saleData) {
    const { items, couponCode, pointsToUse, sucursalId } = saleData;
    
    return await prisma.$transaction(async (tx) => {
      // 1. Validate stock (with row-level locks)
      for (const item of items) {
        const inventory = await tx.$queryRaw`
          SELECT * FROM "BranchInventory" 
          WHERE "skuId" = ${item.skuId} AND "sucursalId" = ${sucursalId}
          FOR UPDATE
        `;
        if (inventory[0].stock < item.quantity) {
          throw new Error(`Insufficient stock for SKU ${item.skuId}`);
        }
      }
      
      // 2. Calculate pricing
      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const discount = await DiscountService.calculate({ items, paymentType });
      const shipping = await ShippingService.calculate({ deliveryType, address });
      const total = subtotal - discount + shipping;
      
      // 3. Create sale
      const sale = await tx.sale.create({
        data: { userId, subtotal, discount, total, status: 'PENDIENTE' }
      });
      
      // 4. Create sale items & update stock
      for (const item of items) {
        await tx.saleItem.create({
          data: { saleId: sale.id, skuId: item.skuId, quantity: item.quantity }
        });
        await tx.branchInventory.update({
          where: { skuId_sucursalId: { skuId: item.skuId, sucursalId } },
          data: { stock: { decrement: item.quantity } }
        });
      }
      
      return sale;
    });
  }
}
```

---

### 5. Prisma Layer (ORM)

**Configuration** (`config/prisma.js`):
```javascript
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 5  // Connection pool size
});

const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
```

**Key Features**:
- Type-safe queries (auto-generated types)
- Transaction support (`prisma.$transaction`)
- Connection pooling
- Migration management (`npx prisma migrate`)
- SQL injection prevention (parameterized queries)

**Common Patterns**:
```javascript
// Find with relations
const product = await prisma.product.findUnique({
  where: { id: 1 },
  include: { skus: true, category: true }
});

// Complex filtering
const sales = await prisma.sale.findMany({
  where: {
    createdAt: { gte: startDate, lte: end Date },
    status: { in: ['PAGADA', 'ENVIADA'] }
  },
  orderBy: { createdAt: 'desc' },
  take: 20
});

// Transaction
await prisma.$transaction([
  prisma.user.update({ where: { id: 1 }, data: { points: { increment: 100 } } }),
  prisma.sale.update({ where: { id: 456 }, data: { status: 'PAGADA' } })
]);
```

---

## Frontend Architecture

### Admin Panel (Next.js 16 + React 19)

**Structure**:
```
admin/src/
├── app/                      # Next.js App Router
│   ├── login/page.tsx       # Public login
│   ├── management/          # Protected routes
│   │   ├── products/
│   │   ├── sales/
│   │   ├── inventory/
│   │   └── ...
│   └── sales/pos/           # Point of Sale
│
├── components/ui/           # shadcn/ui primitives (40+)
├── services/                # API client (axios)
├── store/                   # Zustand state management
└── hooks/                   # Custom React hooks
```

**State Management**:
- **Zustand**: Client state (auth, cart, UI preferences)
- **TanStack Query**: Server state caching

**Authentication Flow**:
```tsx
// authStore.ts
const useAuthStore = create(persist((set) => ({
  user: null,
  accessToken: null,
  login: (user, tokens) => set({ user, accessToken: tokens.accessToken }),
  logout: () => set({ user: null, accessToken: null })
})));

// API client (axios.ts)
axiosInstance.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});
```

---

### Customer Web (Next.js + TailwindCSS)

**Key Pages**:
- `/` - Home with hero & featured products
- `/products` - Product catalog with filters
- `/product/[id]` - Product detail page
- `/cart` - Shopping cart
- `/checkout` - Multi-step checkout wizard
- `/account/orders` - Order history

**Checkout Flow**:
1. Cart review
2. Delivery method selection (pickup/shipping)
3. Address form (if shipping)
4. Payment method selection
5. Order confirmation
6. Payment (if online)

---

## Database Design

### Key Tables

**User Management**:
- `User` - User accounts (email, password, roleId, points)
- `Role` - RBAC roles (SUPER_ADMIN, ADMIN, EMPLEADO, CLIENTE)
- `Permission` - Fine-grained permissions

**Product Catalog**:
- `Product` - Base products (name, description, categoryId)
- `SKU` - Stock Keeping Units (variants with code, barcode, price)
- `VariantOption` - Dynamic attributes (color, size, RAM)
- `Category` - Hierarchical categories

**Inventory**:
- `BranchInventory` - Stock per SKU per branch (composite PK: skuId + sucursalId)
- `StockMovement` - Immutable audit log (type: SALE, PURCHASE, TRANSFER, ADJUSTMENT)
- `StockReservation` - Temporary holds for pending payments

**Sales**:
- `Sale` - Order header (userId, total, status, paymentType, deliveryType)
- `SaleItem` - Order lines (saleId, skuId, quantity, unitPrice)

**Purchasing**:
- `Supplier` - Vendor information
- `Purchase` - Purchase orders to suppliers
- `PurchaseItem` - PO line items

**Transfers**:
- `StockTransfer` - Inter-branch stock movements
- `StockTransferItem` - Transfer line items

**Promotions**:
- `Discount` - Automatic discounts (rules engine)
- `Coupon` - Manual coupon codes
- `Event` - Promotional events (Black Friday, etc.)

### Key Relationships

```mermaid
erDiagram
    User ||--o{ Sale : places
    User }o--|| Role : has
    Product ||--|{ SKU : "has variants"
    SKU ||--o{ SaleItem : "sold in"
    SKU ||--o{ BranchInventory : "stock at"
    Sale ||--|{ SaleItem : contains
    Sale }o--|| Sucursal : "sold at"
```

---

## Communication

### REST API

**Request Format**:
```http
POST /api/sales/checkout
Authorization: Bearer <JWT>
Content-Type: application/json
X-Sucursal-ID: 1

{ "items": [...], "paymentType": "EFECTIVO" }
```

**Response Format** (Standard):
```json
{
  "success": true,
  "data": { "id": 123, "total": 299.99 }
}
```

**Error Format**:
```json
{
  "success": false,
  "message": "Stock insuficiente para Nike Air Max",
  "error_code": "INSUFFICIENT_STOCK"
}
```

---

### WebSocket (Socket.IO)

**Server** (`socket.js`):
```javascript
io.on('connection', (socket) => {
  socket.on('join-branch', (sucursalId) => {
    socket.join(`branch-${sucursalId}`);
  });
  
  // Broadcast stock update
  io.to('branch-1').emit('stock-update', { skuId, newStock });
});
```

**Client** (Admin Panel):
```tsx
const socket = io('http://localhost:8000');
socket.on('stock-update', (data) => {
  queryClient.invalidateQueries(['products']);
});
```

---

## Design Patterns

1. **Repository Pattern**: Prisma acts as repository abstraction
2. **Service Layer Pattern**: Business logic isolated in services
3. **Dependency Injection**: Services injected into controllers
4. **Factory Pattern**: Middleware factories (`restrictTo(...roles)`)
5. **Transaction Script**: Complex operations in service transactions
6. **DTO Pattern**: Request/Response data transfer objects

---

## Security

**Layers**:
1. **Network**: HTTPS/TLS, CORS whitelisting
2. **Application**: Helmet headers, rate limiting (100 req/15min)
3. **Authentication**: JWT (15min expiry), refresh tokens
4. **Authorization**: RBAC with 4 roles, permission matrix
5. **Data**: Prisma parameterization (SQL injection prevention)
6. **Audit**: Complete logging (StockMovement, AccessLog, ErrorLog)

---

**Next**: [Admin Panel Details](./03-admin-panel.md) | [API Reference](./05-api-reference.md)
