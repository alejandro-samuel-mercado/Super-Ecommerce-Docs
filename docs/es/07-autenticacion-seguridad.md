# Autenticación y Seguridad

## Flujo de Autenticación

El sistema utiliza **JSON Web Tokens (JWT)** para una autenticación sin estado (stateless) y segura.

### 1. Diagrama de Autenticación

```mermaid
sequenceDiagram
    Client->>API: POST /auth/login (email, password)
    API->>DB: Verificar credenciales (bcrypt)
    DB-->>API: Usuario válido
    API->>API: Generar Access Token (15min)
    API->>API: Generar Refresh Token (7días)
    API->>DB: Guardar Hash de Refresh Token
    API-->>Client: { accessToken, user } + Cookie(refreshToken)
```

### 2. Ciclo de Vida del Token

1. **Access Token (Corto Plazo)**:
   - Duración: 15 minutos
   - Almacenamiento: Memoria del cliente (Zustand)
   - Uso: Header `Authorization: Bearer <token>`
   - Contenido: `userId`, `role`, `iat`, `exp`

2. **Refresh Token (Largo Plazo)**:
   - Duración: 7 días
   - Almacenamiento: Cookie `HttpOnly` `Secure` `SameSite=Strict`
   - Uso: Endpoint `/auth/refresh`
   - Seguridad: Rotación de tokens (un uso invalida la familia anterior si se detecta robo)

---

## Autorización (RBAC)

El Control de Acceso Basado en Roles (RBAC) restringe el acceso a endpoints específicos.

### Matriz de Roles

| Rol | Descripción | Permisos Clave |
|-----|-------------|----------------|
| **SUPER_ADMIN** | Dueño del sistema | Acceso total, crear admins, ver logs de auditoría |
| **ADMIN** | Gerente de tienda | Gestionar productos, stock, ventas, reportes |
| **EMPLEADO** | Vendedor / Cajero | POS, ver stock, gestionar clientes |
| **CLIENTE** | Comprador final | Comprar, ver sus órdenes, editar perfil |

### Implementación en Código

Middleware `restrictTo` en `src/middlewares/auth.middleware.js`:

```javascript
// Proteger ruta solo para ADMIN y SUPER_ADMIN
router.post('/products', protect, restrictTo('ADMIN', 'SUPER_ADMIN'), createProduct);
```

---

## Medidas de Seguridad

### 1. Protección de Contraseñas
- **Hashing**: `bcryptjs` con 10 salt rounds.
- **Política**: Mínimo 8 caracteres (validado por Zod en frontend y express-validator en backend).
- **Reset**: Token de un solo uso con expiración de 1 hora enviado por email.

### 2. Protección contra Fuerza Bruta
- **Rate Limiting**:
  - Global: 100 peticiones por 15 min por IP.
  - Auth (Login/Register): 5 intentos fallidos bloquean la IP por 1 hora.
- Librería: `express-rate-limit`.

### 3. Seguridad HTTP (Helmet)
Middleware `helmet` configura cabeceras seguras:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY` (previene Clickjacking)
- `Strict-Transport-Security` (HSTS)
- `X-XSS-Protection`

### 4. Validación de Entrada
Todos los datos de entrada se sanean y validan usando `express-validator`:
- Emails normalizados
- Textos saneados (HTML stripping) contra XSS
- Números validados como positivos/enteros

### 5. Prevención de Inyección SQL
El uso de **Prisma ORM** utiliza consultas parametrizadas por defecto, neutralizando ataques de inyección SQL clásicos.

### 6. CORS (Cross-Origin Resource Sharing)
Configurado para aceptar peticiones SOLO desde los dominios del frontend (Admin y Web) definidos en variables de entono.

---

## Prevención de Ataques Avanzados

El sistema implementa medidas de seguridad multicapa para prevenir ataques sofisticados.

### 1. Manipulación de Precios (Zero-Trust Proxy)
*   **Ataque**: Clientes maliciosos modificando el `unitPrice` o `total` en el cuerpo de la petición antes del envío.
*   **Prevención**: El backend **ignora** cualquier dato de precio enviado desde el frontend. Durante el checkout, la API obtiene los precios vigentes directamente de la base de datos y recalcula todos los totales en el servidor.
*   **Resultado**: Es matemáticamente imposible que un usuario pague menos del precio configurado.

### 2. Duplicidad de Órdenes (Idempotencia)
*   **Ataque**: Usuarios haciendo doble clic en el botón de pago o reintentos de red creando órdenes duplicadas y cobros dobles.
*   **Prevención**: El sistema utiliza una verificación de idempotencia con ventana de tiempo (30 segundos) basada en el ID del usuario y la firma del carrito. Si se detecta una petición duplicada en este periodo, la API devuelve la orden existente en lugar de crear una nueva.

### 3. Concurrencia de Stock (Race Conditions)
*   **Ataque**: Múltiples usuarios comprando el último artículo simultáneamente, provocando stock negativo.
*   **Prevención**: El sistema utiliza **Bloqueo a Nivel de Fila (`FOR UPDATE`)** durante la transacción. Cuando un usuario inicia un checkout, la fila del producto específico se bloquea hasta que la reserva de stock se completa, forzando a otras peticiones a esperar.

### 4. Escalada de Privilegios
*   **Ataque**: Intento de un usuario de cambiar su `roleId` mediante la actualización de perfil o manipulación del registro.
*   **Prevención**: 
    *   **Lista Blanca de Campos**: Solo se aceptan campos específicos (nombre, teléfono) en el payload de actualización.
    *   **Middleware RBAC**: Cada endpoint sensible está protegido por una verificación que valida el rol del usuario actual contra los permisos requeridos antes de la ejecución.

### 5. Fuerza Bruta y secuestro de Sesión
*   **Protección**:
    *   **Rate Limiting**: Límites estrictos (20 intentos / 15min) en endpoints de autenticación.
    *   **Rotación de Tokens**: Se emiten nuevos refresh tokens periódicamente, y detectar un token de refresco ya usado provoca la revocación inmediata de toda la familia de sesiones.

---

**Siguiente**: [Flujos y Diagramas](./08-flujos-diagramas.md)
