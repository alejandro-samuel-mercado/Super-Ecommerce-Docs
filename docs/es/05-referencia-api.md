# Referencia de API

Referencia completa de todos los endpoints del backend.

**Base URL**: `http://localhost:8000/api` (desarrollo)

**Autenticación**: La mayoría de los endpoints requieren el header `Authorization: Bearer <JWT>`

---

## Endpoints de Autenticación

### POST `/auth/register`
Crear una nueva cuenta de usuario.

**Público** (no requiere autenticación)

**Request**:
```json
{
  "name": "Juan Pérez",
  "email": "juan@ejemplo.com",
  "password": "passwordSeguro123"
}
```

**Respuesta** (201):
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "name": "Juan Pérez", "email": "juan@ejemplo.com", "role": { "name": "CLIENTE" } },
    "accessToken": "eyJhbGci...",
    "refreshToken": "refresh_token_aqui"
  }
}
```

---

### POST `/auth/login`
Autenticar usuario.

**Público**

**Request**:
```json
{
  "email": "juan@ejemplo.com",
  "password": "passwordSeguro123"
}
```

**Respuesta** (200):
```json
{
  "success": true,
  "data": {
    "user": { ...objeto_usuario },
    "accessToken": "eyJhbGci...",
    "refreshToken": "refresh_token_aqui"
  }
}
```

---

## Endpoints de Productos

### GET `/products`
Listar todos los productos.

**Público**

**Parámetros de Query**:
- `search` (string): Buscar por nombre.
- `categoryId` (number): Filtrar por categoría.
- `minPrice`, `maxPrice` (number): Rango de precios.
- `page` (number): Número de página (defecto: 1).
- `limit` (number): Items por página (defecto: 20).

**Respuesta** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Nike Air Max",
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

## Endpoints de Ventas y Checkout

### POST `/sales/checkout`
Crear una nueva venta (finalizar compra).

**Autenticación Requerida**

**Request**:
```json
{
  "items": [
    { "skuId": 10, "quantity": 2 }
  ],
  "paymentType": "MERCADO_PAGO",
  "deliveryType": "ENVIO_DOMICILIO",
  "shippingAddress": {
    "street": "Av. Principal 123",
    "city": "CABA",
    "zipCode": "1425"
  }
}
```

**Respuesta** (201):
```json
{
  "success": true,
  "data": {
    "id": 456,
    "total": 460.50,
    "status": "PENDIENTE_PAGO",
    "paymentLink": "https://..."
  }
}
```

---

## Módulos de Sucursales

### GET `/branches`
Listar todas las sucursales.

**Público**

---

### POST `/branches`
Crear una nueva sucursal.

**Acceso**: SUPER_ADMIN

---

## Módulo de Promociones y Eventos

### POST `/promos/events`
Crear un evento promocional (ej: Hot Sale).

**Acceso**: ADMIN, SUPER_ADMIN

---

### POST `/promos/discounts`
Crear una regla de descuento avanzada.

**Acceso**: ADMIN, SUPER_ADMIN

---

## Blog y Contenido

### GET `/blog`
Listar entradas del blog.

**Público**

---

## Chat y Mensajería

### GET `/chat/conversations`
Listar conversaciones abiertas con clientes.

**Acceso**: STAFF (Admin/Empleado)

---

## Notificaciones

### GET `/notifications`
Obtener notificaciones del usuario autenticado.

---

## Envíos y Logística

### POST `/shipping/calculate-cost`
Calcular costo de envío.

**Público**

---

## Sistema y Salud

### GET `/system/status`
Verificar la salud del sistema.

**Público**

---

## Códigos de Error

| Código | Mensaje | Significado |
|--------|---------|-------------|
| 400 | Bad Request | Datos inválidos o faltantes |
| 401 | Unauthorized | Token de autenticación inválido o inexistente |
| 403 | Forbidden | Permisos insuficientes |
| 404 | Not Found | El recurso solicitado no existe |
| 422 | Validation Error | Error en la validación de los campos |
| 429 | Too Many Requests | Límite de peticiones excedido |
| 500 | Internal Server Error | Error inesperado en el servidor |

---

**Siguiente**: [Modelo de Datos](./06-modelo-datos.md) | [Seguridad](./07-autenticacion-seguridad.md)
