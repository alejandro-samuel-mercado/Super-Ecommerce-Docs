# Modelo de Datos

## Diagrama Entidad-Relación

```mermaid
erDiagram
    User ||--o{ Sale : realiza
    User ||--o{ Address : tiene
    User }o--|| Role : tiene
    
    Role ||--o{ Permission : tiene
    
    Product ||--|{ SKU : "tiene variantes"
    Product }o--|| Category : pertenece
    
    SKU ||--o{ SaleItem : "en ventas"
    SKU ||--o{ BranchInventory : "stock en"
    SKU ||--o{ PurchaseItem : "comprado en"
    SKU ||--o{ CartItem : "en carritos"
    
    Sucursal ||--o{ BranchInventory : almacena
    Sucursal ||--o{ Sale : "venta en"
    Sucursal ||--o{ User : "empleados de"
    
    Sale ||--|{ SaleItem : contiene
    Sale ||--o{ StockMovement : genera
    
    PurchaseOrder ||--|{ PurchaseItem : contiene
    PurchaseOrder }o--|| Supplier : "proveída por"
    
    Discount ||--o{ Product : aplica_a
    Discount ||--o{ Category : aplica_a
    
    Cart ||--|{ CartItem : contiene
    User ||--|| Cart : tiene
```

---

## Tablas Principales

### 1. Usuarios y Roles

**User**
- `id`: PK
- `email`: Unique, índice
- `password`: Hash bcrypt
- `name`: Nombre completo
- `roleId`: FK -> Role
- `points`: Saldo de puntos de lealtad
- `status`: ACTIVO, INACTIVO, SUSPENDIDO

**Role**
- `id`: PK
- `name`: SUPER_ADMIN, ADMIN, EMPLEADO, CLIENTE
- `description`: Descripción legible

---

### 2. Catálogo de Productos

**Product**
- `id`: PK
- `name`: Nombre del producto
- `description`: Detalles HTML/Texto
- `categoryId`: FK -> Category
- `basePrice`: Precio de referencia
- `status`: ACTIVO, BORRADOR, ARCHIVADO
- `isDigital`: Boolean (si no requiere envío físico)

**SKU (Unidad de Mantenimiento de Stock)**
- `id`: PK
- `productId`: FK -> Product
- `code`: Identificador único (ej: "NIKE-AIR-RED-42")
- `barcode`: Código de barras EAN/UPC
- `price`: Precio de venta actual
- `costPrice`: Costo de adquisición (para reportes de ganancia)

**VariantOption**
- `id`: PK
- `skuId`: FK -> SKU
- `name`: Nombre del atributo (ej: "Talle", "Color")
- `value`: Valor (ej: "42", "Rojo")

**Category**
- `id`: PK
- `name`: Nombre
- `parentId`: FK -> Category (Autoreferencia para jerarquía)

---

### 3. Inventario

**BranchInventory (Stock por Sucursal)**
- `id`: PK
- `skuId`: FK -> SKU
- `sucursalId`: FK -> Sucursal
- `stock`: Cantidad física disponible
- `minStock`: Punto de reorden (alerta)
- `location`: Ubicación en depósito (estante/fila)

**Sucursal**
- `id`: PK
- `name`: Nombre (ej: "Sucursal Centro")
- `address`: Dirección física
- `phone`: Teléfono de contacto

**StockMovement (Auditoría)**
- `id`: PK
- `skuId`: FK -> SKU
- `sucursalId`: FK -> Sucursal
- `type`: SALE, PURCHASE, TRANSFER_IN, TRANSFER_OUT, ADJUSTMENT
- `quantity`: Cantidad (+/-)
- `reason`: Motivo del movimiento
- `userId`: Quién realizó la acción
- `createdAt`: Timestamp inmutable

---

### 4. Ventas

**Sale (Cabecera)**
- `id`: PK
- `userId`: FK -> User
- `sucursalId`: FK -> Sucursal
- `subtotal`: Suma de precios
- `discountAmount`: Total descontado
- `shippingCost`: Costo de envío
- `taxAmount`: Impuestos
- `total`: Monto final a pagar
- `paymentType`: EFECTIVO, TARJETA, MERCADO_PAGO, PUNTOS
- `status`: PENDIENTE, PAGADA, ENVIADA, COMPLETADA, CANCELADA, DEVUELTA

**SaleItem (Detalle)**
- `id`: PK
- `saleId`: FK -> Sale
- `skuId`: FK -> SKU
- `quantity`: Cantidad
- `unitPrice`: Precio al momento de la venta

---

### 5. Compras y Proveedores

**Supplier**
- `id`: PK
- `name`: Nombre de empresa
- `contactEmail`: Email
- `taxId`: CUIT/RUT/RFC

**PurchaseOrder**
- `id`: PK
- `supplierId`: FK -> Supplier
- `status`: BORRADOR, PENDIENTE, EN_CAMINO, RECIBIDA, CANCELADA
- `totalCost`: Costo total de la orden
- `sucursalId`: Destino de la mercadería

---

### 6. Promociones

**Discount**
- `id`: PK
- `name`: Nombre interno
- `type`: PRODUCTO, CATEGORIA, GLOBAL
- `value`: Valor numérico
- `valueType`: PORCENTAJE, MONTO_FIJO
- `startDate`, `endDate`: Vigencia
- `priority`: Orden de aplicación (mayor número = primero)
- `isActive`: Boolean

**Coupon**
- `id`: PK
- `code`: Código único (ej: "SALE2026")
- `usageLimit`: Límite global de usos
- `usedCount`: Contador de usos
- `minPurchase`: Compra mínima requerida

---

### 7. Sistema y Auditoría

**AuditLog**
- `id`: PK
- `action`: Tipo de acción (ej: "CREATE_COUPON", "UPDATE_CONFIG")
- `entityType`: Entidad afectada (PRODUCT, USER, STOCK, etc.)
- `entityId`: ID de la entidad afectada (string)
- `adminId`: FK -> User (El administrador que realizó la acción)
- `changes`: JSON con los cambios realizados (prev vs new)
- `ip`: Dirección IP de la sesión
- `userAgent`: Detalles del navegador/dispositivo
- `createdAt`: Timestamp inmutable

---

**Siguiente**: [Autenticación y Seguridad](./07-autenticacion-seguridad.md)
