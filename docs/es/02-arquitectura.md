# Arquitectura

## Tabla de Contenidos
- [Arquitectura del Sistema](#arquitectura-del-sistema)
- [Capas del Backend](#capas-del-backend)
- [Arquitectura Frontend](#arquitectura-frontend)
- [Diseño de Base de Datos](#diseño-de-base-de-datos)
- [Comunicación](#comunicación)

---

## Arquitectura del Sistema

### Visión General

```mermaid
flowchart TB
    Admin[Panel Admin - Next.js:3000]
    Web[Web Cliente - Next.js:3001]
    API[API Express:8000]
    DB[(PostgreSQL)]
    
    Admin <-->|REST + WebSocket| API
    Web <-->|REST + WebSocket| API
    API <--> DB
    API --> Cloudinary[Cloudinary Imágenes]
    API --> MP[Mercado Pago]
```

**Principios Fundamentales:**
1. **Arquitectura en capas**: Rutas → Middleware → Controladores → Servicios → Prisma → BD.
2. **Seguridad Zero-Trust**: El backend asume que el frontend es hostil. El carrito se recalcula íntegramente del lado servidor consultando la BD.
3. **API sin estado** (auth JWT, sin sesiones acopladas).
4. **Patrón Strategy para Pagos**: `PaymentFactory` delega peticiones dinámicamente a estrategias (`MercadoPagoStrategy`, `PayPalStrategy`) desacoplando la lógica financiera del controlador.
5. **Transacciones ACID e Inmutabilidad**: Snapshots de precios congelados pre-inflación durante la venta. Operaciones atómicas.
6. **Validación fail-fast**: Intercepción de errores nativa a nivel middleware.

---

## Capas del Backend

### 1. Capa de Rutas
**Propósito**: Mapear endpoints HTTP a métodos de controlador

**Ejemplo** (`sale.routes.js`):
```javascript
router.post('/checkout', protect, checkoutLimiter, [
  body('items').isArray({ min: 1 }),
  body('paymentType').isIn(['EFECTIVO', 'TARJETA', 'MERCADO_PAGO']),
  validateRequest
], SaleController.create);
```

**Todos los 27 Archivos de Rutas**:
- `auth.routes.js` - Login, registro, refresh token
- `sale.routes.js` - Checkout, historial de órdenes
- `product.routes.js` - CRUD productos
- `sku.routes.js` - Gestión de variantes
- `category.routes.js` - Categorías de productos
- `user.routes.js` - Gestión de usuarios
- `cart.routes.js` - Carrito de compras
- `coupon.routes.js` - Cupones de descuento
- `discount.routes.js` - Descuentos automáticos
- `purchase.routes.js` - Órdenes de compra a proveedores
- `stock-transfer.routes.js` - Transferencias entre sucursales
- `sucursal.routes.js` - Gestión de sucursales
- `supplier.routes.js` - CRUD proveedores
- `shipping.routes.js` - Zonas de envío
- `payment.routes.js` - Pagos directos y Webhooks IPN (Notificaciones asíncronas de MercadoPago/Stripe)
- `report.routes.js` - Reportes B2B y análisis
- `config.routes.js` - Configuración corporativa del sistema
- `notification.routes.js` - Notificaciones en la app
- `comment.routes.js` - Reseñas de productos
- `upload.routes.js` - Subida de imágenes
- `admin.routes.js` - Operaciones exclusivas de admin
- `admin-stock.routes.js` - Ajustes de stock
- `transfer.routes.js` - (deprecado, usar stock-transfer)
- `chat.routes.js` - Chat de soporte al cliente
- `auto-response.routes.js` - Automatización de chatbot
- `promo.routes.js` - Eventos promocionales
- `system.routes.js` - Salud del sistema y mantenimiento

---

### 2. Pipeline de Middleware

**Orden de Ejecución** (desde `app.js`):
```javascript
app.use(helmet());              // 1. Cabeceras de seguridad
app.use(cors({...}));           // 2. Validación CORS
app.use(express.json());        // 3. Parseo JSON
app.use('/api', apiLimiter);    // 4. Rate limit (100 req/15min)
// Middleware específico de ruta aplicado inline
```

**Middleware Clave**:

**`protect` (Autenticación)**:
```javascript
// Extraer JWT → Verificar → Cargar usuario de BD → Adjuntar a req.user
const protect = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  const decoded = AuthUtils.verifyAccessToken(token);
  req.user = await prisma.user.findUnique({ 
    where: { id: decoded.id }, 
    include: { role: true } 
  });
  if (!req.user || req.user.status !== 'ACTIVO') {
    return res.status(401).json({ success: false, message: 'No autorizado' });
  }
  next();
};
```

**`restrictTo` (Autorización)**:
```javascript
const restrictTo = (...roles) => (req, res, next) => {
  if (req.user.role.name === 'SUPER_ADMIN') return next(); // Bypass
  if (!roles.includes(req.user.role.name)) {
    return res.status(403).json({ success: false, message: 'Acceso denegado' });
  }
  next();
};
```

---

### 3. Capa de Controlador

**Responsabilidad**: Manejar HTTP, delegar lógica de negocio a servicios

**Patrón**:
```javascript
class SaleController {
  async create(req, res, next) {
    try {
      const userId = req.user.id;
      const saleData = req.body;
      
      // Llamar servicio (lógica de negocio)
      const sale = await SaleService.createSale(userId, saleData);
      
      // Formatear respuesta
      res.status(201).json({ success: true, data: sale });
    } catch (error) {
      // Manejar errores conocidos
      if (error.message.includes('stock')) {
        return res.status(400).json({ success: false, message: error.message });
      }
      next(error); // Errores desconocidos → manejador global
    }
  }
}
```

**Controladores** (27 total): Coinciden 1:1 con archivos de rutas

---

### 4. Capa de Servicio

**Responsabilidad**: TODA la lógica de negocio

**Servicios Clave**:
- `sale.service.js` - Lógica central de creación de ventas (400+ líneas)
- `discount.service.js` - Motor de cálculo de descuentos
- `coupon.service.js` - Validación y redención de cupones
- `shipping.service.js` - Cálculo de costos de envío
- `product.service.js` - CRUD de productos con imágenes
- `stock.service.js` - Gestión de inventario
- `auth.service.js` - Generación JWT y hashing de contraseñas
- `payment.adapter.js` - Integración Mercado Pago

**Ejemplo** (Servicio de Ventas - Simplificado):
```javascript
class SaleService {
  async createSale(userId, saleData) {
    const { items, couponCode, pointsToUse, sucursalId } = saleData;
    
    return await prisma.$transaction(async (tx) => {
      // 1. Validar stock (con locks a nivel de fila)
      for (const item of items) {
        const inventory = await tx.$queryRaw`
          SELECT * FROM "BranchInventory" 
          WHERE "skuId" = ${item.skuId} AND "sucursalId" = ${sucursalId}
          FOR UPDATE
        `;
        if (inventory[0].stock < item.quantity) {
          throw new Error(`Stock insuficiente para SKU ${item.skuId}`);
        }
      }
      
      // 2. Calcular precios
      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const discount = await DiscountService.calculate({ items, paymentType });
      const shipping = await ShippingService.calculate({ deliveryType, address });
      const total = subtotal - discount + shipping;
      
      // 3. Crear venta
      const sale = await tx.sale.create({
        data: { userId, subtotal, discount, total, status: 'PENDIENTE' }
      });
      
      // 4. Crear items de venta y actualizar stock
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

### 5. Capa Prisma (ORM)

**Configuración** (`config/prisma.js`):
```javascript
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 5  // Tamaño del pool de conexiones
});

const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
```

**Características Clave**:
- Consultas type-safe (tipos auto-generados)
- Soporte de transacciones (`prisma.$transaction`)
- Connection pooling
- Gestión de migraciones (`npx prisma migrate`)
- Prevención de inyección SQL (consultas parametrizadas)

**Patrones Comunes**:
```javascript
// Buscar con relaciones
const product = await prisma.product.findUnique({
  where: { id: 1 },
  include: { skus: true, category: true }
});

// Filtrado complejo
const sales = await prisma.sale.findMany({
  where: {
    createdAt: { gte: startDate, lte: endDate },
    status: { in: ['PAGADA', 'ENVIADA'] }
  },
  orderBy: { createdAt: 'desc' },
  take: 20
});

// Transacción
await prisma.$transaction([
  prisma.user.update({ where: { id: 1 }, data: { points: { increment: 100 } } }),
  prisma.sale.update({ where: { id: 456 }, data: { status: 'PAGADA' } })
]);
```

---

## Arquitectura Frontend

### Panel de Administración (Next.js 16 + React 19)

**Estructura**:
```
admin/src/
├── app/                      # Next.js App Router
│   ├── login/page.tsx       # Login público
│   ├── management/          # Rutas protegidas
│   │   ├── products/
│   │   ├── sales/
│   │   ├── inventory/
│   │   └── ...
│   └── sales/pos/           # Punto de Venta
│
├── components/ui/           # Primitivas shadcn/ui (40+)
├── services/                # Cliente API (axios)
├── store/                   # Gestión de estado Zustand
└── hooks/                   # Hooks personalizados React
```

**Gestión de Estado**:
- **Zustand**: Estado del cliente (auth, carrito, preferencias UI)
- **TanStack Query**: Cache de estado del servidor

**Flujo de Autenticación**:
```tsx
// authStore.ts
const useAuthStore = create(persist((set) => ({
  user: null,
  accessToken: null,
  login: (user, tokens) => set({ user, accessToken: tokens.accessToken }),
  logout: () => set({ user: null, accessToken: null })
})));

// Cliente API (axios.ts)
axiosInstance.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});
```

---

### Web del Cliente (Next.js + TailwindCSS)

**Páginas Clave**:
- `/` - Inicio con hero y productos destacados
- `/products` - Catálogo con filtros
- `/product/[id]` - Detalle de producto
- `/cart` - Carrito de compras
- `/checkout` - Wizard checkout multi-paso
- `/account/orders` - Historial de pedidos

**Flujo de Checkout**:
1. Revisión de carrito
2. Selección método de entrega (retiro/envío)
3. Formulario de dirección (si es envío)
4. Selección método de pago
5. Confirmación de orden
6. Pago (si es online)

---

## Diseño de Base de Datos

### Tablas Clave

**Gestión de Usuarios**:
- `User` - Cuentas de usuario (email, password, roleId, puntos  )
- `Role` - Roles RBAC (SUPER_ADMIN, ADMIN, EMPLEADO, CLIENTE)
- `Permission` - Permisos detallados

**Catálogo de Productos**:
- `Product` - Productos base (nombre, descripción, categoryId)
- `SKU` - Unidades de Almacenamiento (variantes con código, barcode, precio)
- `VariantOption` - Atributos dinámicos (color, talle, RAM)
- `Category` - Categorías jerárquicas

**Inventario**:
- `BranchInventory` - Stock por SKU por sucursal (PK compuesto: skuId + sucursalId)
- `StockMovement` - Log de auditoría inmutable (tipo: SALE, PURCHASE, TRANSFER, ADJUSTMENT)
- `StockReservation` - Retenciones temporales para pagos pendientes

**Ventas**:
- `Sale` - Encabezado de orden (userId, total, status, paymentType, deliveryType)
- `SaleItem` - Líneas de orden (saleId, skuId, quantity, unitPrice)

**Compras**:
- `Supplier` - Información de proveedores
- `Purchase` - Órdenes de compra a proveedores
- `PurchaseItem` - Items de OC

**Transferencias**:
- `StockTransfer` - Movimientos de stock entre sucursales
- `StockTransferItem` - Items de transferencia

**Promociones**:
- `Discount` - Descuentos automáticos (motor de reglas)
- `Coupon` - Códigos de cupón manuales
- `Event` - Eventos promocionales (Black Friday, etc.)

### Relaciones Clave

```mermaid
erDiagram
    User ||--o{ Sale : realiza
    User }o--|| Role : tiene
    Product ||--|{ SKU : "tiene variantes"
    SKU ||--o{ SaleItem : "vendido en"
    SKU ||--o{ BranchInventory : "stock en"
    Sale ||--|{ SaleItem : contiene
    Sale }o--|| Sucursal : "vendido en"
```

---

## Comunicación

### API REST

**Formato de Solicitud**:
```http
POST /api/sales/checkout
Authorization: Bearer <JWT>
Content-Type: application/json
X-Sucursal-ID: 1

{ "items": [...], "paymentType": "EFECTIVO" }
```

**Formato de Respuesta** (Estándar):
```json
{
  "success": true,
  "data": { "id": 123, "total": 299.99 }
}
```

**Formato de Error**:
```json
{
  "success": false,
  "message": "Stock insuficiente para Nike Air Max",
  "error_code": "INSUFFICIENT_STOCK"
}
```

---

### WebSocket (Socket.IO)

**Servidor** (`socket.js`):
```javascript
io.on('connection', (socket) => {
  socket.on('join-branch', (sucursalId) => {
    socket.join(`branch-${sucursalId}`);
  });
  
  // Broadcast actualización de stock
  io.to('branch-1').emit('stock-update', { skuId, newStock });
});
```

**Cliente** (Panel Admin):
```tsx
const socket = io('http://localhost:8000');
socket.on('stock-update', (data) => {
  queryClient.invalidateQueries(['products']);
});
```

---

## Patrones de Diseño

1. **Patrón Repository**: Prisma actúa como abstracción de repositorio
2. **Patrón Service Layer**: Lógica de negocio aislada en servicios
3. **Inyección de Dependencias**: Servicios inyectados en controladores
4. **Patrón Factory**: Factories de middleware (`restrictTo(...roles)`)
5. **Transaction Script**: Operaciones complejas en transacciones de servicio
6. **Patrón DTO**: Objetos de transferencia de datos Request/Response

---

## Seguridad

**Capas**:
1. **Red**: HTTPS/TLS, whitelist CORS
2. **Aplicación**: Cabeceras Helmet, rate limiting (100 req/15min)
3. **Autenticación**: JWT (15min expiración), refresh tokens
4. **Autorización**: RBAC con 4 roles, matriz de permisos
5. **Datos**: Parametrización Prisma (prevención inyección SQL)
6. **Auditoría**: Logging completo (StockMovement, AccessLog, ErrorLog)

---

**Siguiente**: [Detalles Panel Admin](./03-panel-admin.md) | [Referencia API](./05-referencia-api.md)
