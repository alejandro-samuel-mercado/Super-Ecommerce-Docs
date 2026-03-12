---
layout: doc
---

# Deployment and Environment Guide

This guide provides a comprehensive list of environment variables, installation steps, and production considerations for all components of the system.

## 🔑 Environment Variables

### 1. Backend API (`.env`)

| Variable | Description | Example / Default |
|----------|-------------|-------------------|
| `PORT` | Port where the API server runs | `8000` |
| `NODE_ENV` | Environment mode | `production` / `development` |
| `DATABASE_URL` | PostgreSQL connection string (with SSL for Neon) | `postgresql://user:pass@host/db?sslmode=require` |
| `FRONTEND_URL` | Full URL of the Customer Web frontend | `https://store.example.com` |
| `STORE_NAME` | Name of your store (used in emails/payments) | `My Super Store` |
| `JWT_SECRET` | Secret key for signing access tokens | `your_strong_secret_key` |
| `JWT_REFRESH_SECRET` | Secret key for refresh tokens | `your_refresh_secret_key` |
| `JWT_EXPIRES_IN` | Access token expiration time | `6h` |
| `STOCK_RESERVATION_TTL_MINUTES` | Minutes to hold stock for pending orders | `30` |

#### Integrations: Cloudinary (Images)
| Variable | Description |
|----------|-------------|
| `CLOUDINARY_CLOUD_NAME` | Cloud ID from Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | API Key |
| `CLOUDINARY_API_SECRET` | API Secret |

#### Integrations: Payment Gateways
| Variable | Description |
|----------|-------------|
| `MP_ACCESS_TOKEN` | Mercado Pago Production Access Token |
| `MP_WEBHOOK_SECRET` | Mercado Pago Webhook Secret for signature validation |
| `STRIPE_SECRET_KEY` | Stripe Production Secret Key |
| `STRIPE_WEBHOOK_SECRET` | Stripe Webhook signing secret |
| `PAYPAL_CLIENT_ID` | PayPal Client ID |
| `PAYPAL_CLIENT_SECRET` | PayPal Secret |
| `PAYPAL_MODE` | PayPal Environment (`sandbox` or `live`) |

#### Integrations: Email (SMTP)
| Variable | Description |
|----------|-------------|
| `SMTP_HOST` | SMTP Server address (e.g., `smtp.gmail.com`) |
| `SMTP_PORT` | Port (usually `587` for TLS) |
| `SMTP_USER` | Email username |
| `SMTP_PASS` | App password (not your main account password) |

#### Integrations: Google Login (OAuth)
| Variable | Description |
|----------|-------------|
| `GOOGLE_CLIENT_ID` | Google Developer Console Client ID |
| `GOOGLE_CLIENT_SECRET` | Google Client Secret |
| `GOOGLE_CALLBACK_URL` | Callback URL: `https://api.example.com/api/auth/google/callback` |

---

### 2. Admin Panel & Customer Web (`.env.local`)

Both applications require the API URL to communicate with the backend.

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Public URL of the Backend API | `https://api.example.com/api` |

---

## 🛠️ Step-by-Step Installation

### Prerequisites
- **Node.js** v20 or higher.
- **PostgreSQL** instance (Neon DB recommended).
- **Git** for version control.

### 1. Setup Backend API
```bash
cd Super-Ecommerce-Api
npm install

# Database initialization
npx prisma generate        # Sync prisma client with your schema
npx prisma migrate deploy  # Apply migrations to production database
npx prisma db seed         # Create default roles and Super Admin
```

### 2. Setup Admin Panel
```bash
cd Super-Ecommerce-Admin
npm install
npm run build              # Generate optimized production build
```

### 3. Setup Customer Web
```bash
cd Super-Ecommerce-client
npm install
npm run build              # Generate optimized production build
```

---

## 🚀 Production Execution

### Backend
We recommend using a process manager like **PM2** to keep the API running.
```bash
npm start
# OR using PM2
pm2 start src/server.js --name "ecommerce-api"
```

### Frontends (Next.js)
Both the Admin and Client apps are Next.js applications.
```bash
npm start
```

---

## 🛡️ Security Best Practices
1. **Always use HTTPS**: Ensure your API and Frontends are served over SSL.
2. **Secrets Management**: Never commit your `.env` files to Git. Use the environment variables settings in your hosting provider (Vercel, Railway, etc.).
3. **Database Security**: Use a strong password and whitelist only the production server IPs in your database firewall if possible.
4. **Rate Limiting**: The backend has built-in rate limiting; ensure it's configured appropriately for your traffic.

---

**Next Steps**: [Architecture](./02-architecture) | [System Overview](./index)
