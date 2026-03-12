# Authentication and Security

Complete guide to authentication, authorization, and security measures.

---

## Authentication Flow

### Registration

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant AuthService
    participant DB
    
    Client->>API: POST /auth/register { email, password, name }
    API->>AuthService: register(data)
    AuthService->>AuthService: hashPassword(password) [bcrypt, salt:10]
    AuthService->>DB: Create User { email, hashedPassword, roleId: CLIENTE }
    DB-->>AuthService: user
    AuthService->>AuthService: generateTokens(user)
    AuthService-->>API: { user, accessToken, refreshToken }
    API-->>Client: 201 { success: true, data: {...} }
```

**Security Measures**:
- Password hashed with bcrypt (salt rounds: 10)
- Email uniqueness enforced at database level
- Default role: CLIENTE
- Rate limit: 20 attempts / 15 minutes

---

### Login

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Auth MW
    participant AuthService
    participant DB
    
    Client->>API: POST /auth/login { email, password }
    API->>Auth MW: authLimiter (20 req/15min)
    Auth MW->>AuthService: login(email, password)
    AuthService->>DB: findUser(email)
    DB-->>AuthService: user
    AuthService->>AuthService: bcrypt.compare(password, user.password)
    alt Password Valid
        AuthService->>AuthService: generateAccessToken(user) [15min expiry]
        AuthService->>AuthService: generateRefreshToken(user) [30 days]
        AuthService->>DB: Store refreshToken (hashed)
        AuthService-->>API: { user, accessToken, refreshToken }
        API-->>Client: 200 { success: true, data: {...} }
    else Invalid Password
        AuthService-->>API: Error
        API-->>Client: 401 { success: false, message: "Invalid credentials" }
    end
```

**JWT Payload**:
```json
{
  "id": 1,
  "email": "user@example.com",
  "role": "CLIENTE",
  "iat": 1708200000,
  "exp": 1708200900
}
```

**Token Expiry**:
- Access Token: 15 minutes
- Refresh Token: 30 days

---

### Token Refresh

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant AuthService
    participant DB
    
    Client->>API: POST /auth/refresh { refreshToken }
    API->>AuthService: refreshAccessToken(refreshToken)
    AuthService->>AuthService: verifyRefreshToken(token)
    AuthService->>DB: Find refreshToken (hashed)
    alt Valid & Not Revoked
        DB-->>AuthService: refreshTokenRecord
        AuthService->>AuthService: generateAccessToken(user)
        AuthService-->>API: { accessToken }
        API-->>Client: 200 { success: true, data: { accessToken } }
    else Invalid/Revoked
        AuthService-->>API: Error
        API-->>Client: 401 { success: false, message: "Invalid refresh token" }
    end
```

**Refresh Token Security**:
- Stored hashed in database
- Can be revoked (logout)
- Rotation: New refresh token issued periodically

---

## Authorization (RBAC)

### Role Hierarchy

```
SUPER_ADMIN (Bypass all checks)
  ↓
ADMIN (Full management access)
  ↓
EMPLEADO (POS + limited inventory)
  ↓
CLIENTE (Public customer)
```

### Permission Matrix

| Resource | SUPER_ADMIN | ADMIN | EMPLEADO | CLIENTE |
|----------|-------------|-------|----------|---------|
| **Products** |
| View | ✅ | ✅ | ✅ | ✅ |
| Create/Edit | ✅ | ✅ | ❌ | ❌ |
| Delete | ✅ | ✅ | ❌ | ❌ |
| **Sales** |
| Create (POS) | ✅ | ✅ | ✅ | ❌ |
| Create (Online) | ✅ | ✅ | ✅ | ✅ |
| View All | ✅ | ✅ | ✅ | ❌ |
| View Own | ✅ | ✅ | ✅ | ✅ |
| Update Status | ✅ | ✅ | ✅ | ❌ |
| **Inventory** |
| View | ✅ | ✅ | ✅ (readonly) | ❌ |
| Adjust Stock | ✅ | ✅ | ❌ | ❌ |
| Transfers | ✅ | ✅ | ❌ | ❌ |
| **Purchases** |
| Create PO | ✅ | ✅ | ❌ | ❌ |
| Receive PO | ✅ | ✅ | ❌ | ❌ |
| **Users** |
| View All | ✅ | ❌ | ❌ | ❌ |
| Change Roles | ✅ | ❌ | ❌ | ❌ |
| Suspend/Delete | ✅ | ❌ | ❌ | ❌ |
| **Config** |
| View | ✅ | ✅ | ✅ | ✅ |
| Edit | ✅ | ❌ | ❌ | ❌ |
| **Reports** |
| View | ✅ | ✅ | ❌ | ❌ |
| Export | ✅ | ✅ | ❌ | ❌ |

### Middleware Implementation

**`protect` Middleware** (auth.middleware.js):
```javascript
const authenticate = async (req, res, next) => {
  try {
    // 1. Extract token
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No autorizado. Token faltante.' });
    }

    const token = authHeader.split(' ')[1];
    
    // 2. Verify JWT
    const decoded = AuthUtils.verifyAccessToken(token);  // jwt.verify(token, JWT_SECRET)

    // 3. Load user from DB
    const user = await prisma.user.findUnique({
      where: { id: parseInt(decoded.id) },
      include: { role: true }
    });

    // 4. Validate user status
    if (!user || user.status !== 'ACTIVO') {
      return res.status(401).json({ success: false, message: 'Usuario inactivo' });
    }

    // 5. Attach to request
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token inválido o expirado' });
  }
};
```

**`restrictTo` Middleware**:
```javascript
const authorize = (...roles) => {
  const allowedRoles = Array.isArray(roles[0]) ? roles[0] : roles;

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    // SUPER_ADMIN bypass
    if (req.user.role.name === 'SUPER_ADMIN') {
      return next();
    }

    // Check role
    if (!allowedRoles.includes(req.user.role.name)) {
      console.warn(`[RBAC] Access denied for ${req.user.role.name} to ${req.originalUrl}`);
      return res.status(403).json({ success: false, message: 'Acceso denegado. Rol insuficiente.' });
    }

    next();
  };
};
```

**Usage**:
```javascript
// Single role
router.delete('/products/:id', protect, restrictTo('ADMIN'), ProductController.delete);

// Multiple roles
router.get('/sales', protect, restrictTo('ADMIN', 'SUPER_ADMIN', 'EMPLEADO'), SaleController.getAll);
```

---

## Security Measures

### 1. Password Security

**Hashing**: `bcrypt` with 10 salt rounds
```javascript
const bcrypt = require('bcryptjs');

// Registration
const hashedPassword = await bcrypt.hash(password, 10);

// Login
const isValid = await bcrypt.compare(inputPassword, user.password);
```

**Requirements**:
- Minimum 6 characters (validated at API level)
- Stored hashed, never plaintext

---

### 2. SQL Injection Prevention

**Prisma ORM**: All queries parameterized automatically
```javascript
// Safe: Prisma parameterizes
const user = await prisma.user.findUnique({ where: { email } });

// Even raw queries use parameterization
const result = await prisma.$queryRaw`SELECT * FROM users WHERE email = ${email}`;
```

---

### 3. XSS Protection

**Input Sanitization**: `express-validator` cleans inputs
```javascript
body('email').isEmail().normalizeEmail(),
body('name').trim().escape()
```

**React Auto-Escaping**: React automatically escapes JSX content

---

### 4. CORS Policy

**Whitelist Origins**:
```javascript
app.use(cors({
  origin: [
    'http://localhost:3000',  // Admin Panel
    'http://localhost:3001',  // Customer Web
    process.env.ADMIN_URL,    // Production admin
    process.env.WEB_URL       // Production web
  ],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'x-sucursal-id']
}));
```

---

### 5. Rate Limiting

**Global Limiter**:
```javascript
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,  // 100 requests per IP
  message: { success: false, message: 'Demasiadas solicitudes' }
});
```

**Auth Limiter** (stricter):
```javascript
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,  // Only 20 login attempts
  message: { success: false, message: 'Demasiados intentos de inicio de sesión' }
});
```

---

### 6. Helmet Security Headers

```javascript
app.use(helmet());
```

**Headers Set**:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000`

---

### 7. Audit Logging

**Access Logs**: All API requests logged
```javascript
app.use(morgan('dev'));  // Development
app.use(morgan('combined', { stream: accessLogStream }));  // Production
```

**Error Logs**: Stored in database
```javascript
// Global error handler (app.js)
app.use(async (err, req, res, next) => {
  const logId = await LoggerService.log(err, {
    url: req.originalUrl,
    method: req.method,
    userId: req.user?.id,
    ip: req.ip,
    body: req.body
  });

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message,
    reference_id: logId  // User can quote this to support
  });
});
```

**Stock Movement Log**: Immutable audit trail
- Every stock change recorded in `StockMovement` table
- Never updated or deleted
- Includes: SKU, quantity, type, reason, timestamp, user

---

## Advanced Attack Prevention

The system implements multi-layered security measures to prevent sophisticated attacks.

### 1. Price Manipulation (Zero-Trust Proxy)
*   **Attack**: Malicious clients modifying the `unitPrice` or `total` in the request body before submission.
*   **Prevention**: The backend **ignores** any price data sent from the frontend. During checkout, the API fetches current prices directly from the database and recalculates all totals server-side.
*   **Result**: It is mathematically impossible for a user to pay less than the configured price.

### 2. Double-Checkout (Idempotency)
*   **Attack**: Users double-clicking the "Pay" button or network retries creating duplicate orders and charging twice.
*   **Prevention**: The system uses a sliding-window idempotency check (30 seconds) based on the user's ID and cart signature. If a duplicate request is detected within this window, the API returns the existing order instead of creating a new one.

### 3. Stock Concurrency (Race Conditions)
*   **Attack**: Multiple users buying the last item simultaneously, leading to negative stock.
*   **Prevention**: The system uses **Row-Level Locking (`FOR UPDATE`)** during the database transaction. When a user starts a checkout, the specific product row is locked until the stock reservation is complete, forcing other requests to wait.

### 4. Privilege Escalation
*   **Attack**: A user attempting to change their `roleId` via profile update or registry manipulation.
*   **Prevention**: 
    *   Strict **Input Whitelisting**: Only specific fields (name, phone) are accepted in the user update payload.
    *   **RBAC Middleware**: Every sensitive endpoint is guarded by a role-check that validates the current user's role against the required permissions before execution.

### 5. Brute Force & Session Hijacking
*   **Protection**:
    *   **Rate Limiting**: Stricter limits (20 attempts / 15min) on authentication endpoints.
    *   **Token Rotation**: New refresh tokens are issued periodically, and detecting an used refresh token triggers an immediate revocation of the entire session family.

---

**Next**: [Flow Diagrams](./08-flows-and-sequence-diagrams.md) | [Deployment](./09-deployment-and-environment.md)
