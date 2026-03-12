---
layout: doc
---

# Guía de Despliegue y Entorno

Esta guía proporciona una lista exhaustiva de variables de entorno, pasos de instalación y consideraciones de producción para todos los componentes del sistema.

## 🔑 Variables de Entorno

### 1. API Backend (`.env`)

| Variable | Descripción | Ejemplo / Valor por Defecto |
|----------|-------------|----------------------------|
| `PORT` | Puerto donde corre el servidor de la API | `8000` |
| `NODE_ENV` | Modo del entorno | `production` / `development` |
| `DATABASE_URL` | Cadena de conexión PostgreSQL (con SSL para Neon) | `postgresql://user:pass@host/db?sslmode=require` |
| `FRONTEND_URL` | URL completa del frontend para clientes | `https://tienda.ejemplo.com` |
| `STORE_NAME` | Nombre de tu tienda (usado en emails/pagos) | `Mi Super Tienda` |
| `JWT_SECRET` | Clave secreta para firmar tokens de acceso | `tu_clave_secreta_fuerte` |
| `JWT_REFRESH_SECRET` | Clave secreta para tokens de renovación | `tu_clave_refresh_secreta` |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token de acceso | `6h` |
| `STOCK_RESERVATION_TTL_MINUTES` | Minutos que se reserva el stock para órdenes pendientes | `30` |

#### Integración: Cloudinary (Imágenes)
| Variable | Descripción |
|----------|-------------|
| `CLOUDINARY_CLOUD_NAME` | ID de la nube desde el dashboard de Cloudinary |
| `CLOUDINARY_API_KEY` | API Key |
| `CLOUDINARY_API_SECRET` | API Secret |

#### Integración: Pasarelas de Pago
| Variable | Descripción |
|----------|-------------|
| `MP_ACCESS_TOKEN` | Token de Acceso de Producción de Mercado Pago |
| `MP_WEBHOOK_SECRET` | Secreto de Webhook de Mercado Pago para validación |
| `STRIPE_SECRET_KEY` | Clave Secreta de Producción de Stripe |
| `STRIPE_WEBHOOK_SECRET` | Secreto de firma de Webhooks de Stripe |
| `PAYPAL_CLIENT_ID` | Client ID de PayPal |
| `PAYPAL_CLIENT_SECRET` | Secret de PayPal |
| `PAYPAL_MODE` | Entorno de PayPal (`sandbox` o `live`) |

#### Integración: Email (SMTP)
| Variable | Descripción |
|----------|-------------|
| `SMTP_HOST` | Dirección del servidor SMTP (ej: `smtp.gmail.com`) |
| `SMTP_PORT` | Puerto (usualmente `587` para TLS) |
| `SMTP_USER` | Usuario del correo |
| `SMTP_PASS` | Contraseña de aplicación (no la de tu cuenta principal) |

#### Integración: Google Login (OAuth)
| Variable | Descripción |
|----------|-------------|
| `GOOGLE_CLIENT_ID` | Client ID de Google Developer Console |
| `GOOGLE_CLIENT_SECRET` | Secret de Cliente de Google |
| `GOOGLE_CALLBACK_URL` | URL de retorno: `https://api.ejemplo.com/api/auth/google/callback` |

---

### 2. Panel Admin y Web Cliente (`.env.local`)

Ambas aplicaciones requieren la URL de la API para comunicarse con el backend.

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | URL pública de la API Backend | `https://api.ejemplo.com/api` |

---

## 🛠️ Instalación Paso a Paso

### Requisitos Previos
- **Node.js** v20 o superior.
- **PostgreSQL** (se recomienda Neon DB).
- **Git** para control de versiones.

### 1. Configurar API Backend
```bash
cd Super-Ecommerce-Api
npm install

# Inicialización de la Base de Datos
npx prisma generate        # Sincroniza el cliente prisma con tu esquema
npx prisma migrate deploy  # Aplica las migraciones a la base de datos de producción
npx prisma db seed         # Crea los roles por defecto y el Super Admin
```

### 2. Configurar Panel Admin
```bash
cd Super-Ecommerce-Admin
npm install
npm run build              # Genera la versión optimizada para producción
```

### 3. Configurar Web Cliente (Frontend)
```bash
cd Super-Ecommerce-client
npm install
npm run build              # Genera la versión optimizada para producción
```

---

## 🚀 Ejecución en Producción

### Backend
Recomendamos usar un gestor de procesos como **PM2** para mantener la API corriendo permanentemente.
```bash
npm start
# O usando PM2
pm2 start src/server.js --name "ecommerce-api"
```

### Frontends (Next.js)
Tanto la aplicación de Admin como la de Cliente son apps de Next.js.
```bash
npm start
```

---

## 🛡️ Mejores Prácticas de Seguridad
1. **Usar siempre HTTPS**: Asegúrate de que tanto tu API como tus Frontends usen certificados SSL.
2. **Gestión de Secretos**: Nunca subas tus archivos `.env` a Git. Usa la configuración de variables de entorno de tu proveedor de hosting (Vercel, Railway, etc.).
3. **Seguridad de Base de Datos**: Usa una contraseña fuerte y, si es posible, permite solo las IPs de tus servidores de producción en el firewall de la base de datos.
4. **Rate Limiting**: El backend tiene limitación de peticiones integrada; asegúrate de que esté configurada acorde a tu tráfico esperado.

---

**Siguientes Pasos**: [Arquitectura](./02-arquitectura) | [Descripción General](./index)
