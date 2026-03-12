# Sitio Web del Cliente

## Descripción General

La aplicación de cara al cliente permite a los usuarios navegar productos, gestionar su carrito y realizar compras en línea. Está construida con Next.js para un rendimiento óptimo y SEO.

**Acceso**: `http://localhost:3001` (dev) | `https://www.tutienda.com` (prod)

**Tecnologías Clave**:
- Next.js 16 (App Router)
- React 19
- TailwindCSS 4
- Zustand (Gestión de Carrito)
- Mercado Pago SDK

---

## Páginas Principales

### 1. Inicio (`/`)
**Características**:
- **Banner Hero**: Slider promocional con imágenes de alta calidad
- **Secciones Destacadas**: "Más Vendidos", "Nuevos Ingresos", "Ofertas"
- **Navegación**: Menú principal con categorías y buscador
- **Pie de Página**: Enlaces de contacto, redes sociales, información legal

**Componentes**:
- `HeroSection.tsx`
- `FeaturedProducts.tsx`
- `CategoryGrid.tsx`

### 2. Catálogo (`/products`)
**Características**:
- **Grilla de Productos**: Visualización responsive de productos
- **Filtros Laterales**:
  - Por Categoría (árbol jerárquico)
  - Por Rango de Precio
  - Por Atributos (Talle, Color)
- **Ordenamiento**: Menor precio, Mayor precio, Más recientes
- **Paginación**: Navegación entre páginas de resultados
- **Buscador**: Búsqueda en tiempo real por nombre/descripción

**Lógica de Filtrado**:
Los filtros se mantienen en la URL (Query Params) para permitir compartir búsquedas:
`/products?category=zapatillas&min_price=10000&sort=price_asc`

### 3. Detalle de Producto (`/products/[id]`)
**Características**:
- **Galería de Imágenes**: Zoom y carrusel de imágenes
- **Selector de Variantes**: Selección de Color/Talle (actualiza stock disponible)
- **Precio Dinámico**: Muestra precio base y precio promocional si existe
- **Botón Agregar al Carrito**: Valida stock y agrega al estado global
- **Productos Relacionados**: Sugerencias basadas en la categoría

**Gestión de Stock**:
El frontend verifica el stock disponible de la variante seleccionada antes de permitir agregar al carrito.

### 4. Blog y Contenidos SEO (`/blog` y `/faq`)
**Características**:
- **Magazine UI**: Artículos e imágenes sincronizadas con el panel CMS Administrativo (Banners, Marquees)
- **FAQs Interactivas**: Base de conocimiento con acordeones dinámicos y buscador de dudas comunes

### 5. Chatbot Flotante B2C en Vivo (Live Chat)
**Características**:
- **Bandeja Inteligente (Zendesk-Style)**: El usuario puede desplegar un chat y solicitar soporte de IA o ayuda Humana. Todo es enrutado y respondido vía WebSocket desde el CX Inbox de los Empleados en el Administrador.
- **Contexto Híbrido**: El chat le envía automáticamente al empleado lo que sea que el cliente tenga en su carrito.

### 6. Carrito de Compras (`/cart`)
**Características**:
- Lista de items seleccionados con foto, detalles y subtotal
- Selector de cantidad (respetando límite de stock)
- Eliminación de items
- Resumen de costos (Subtotal, Envío estimado, Total)
- Input para cupón de descuento
- **Persistencia**: El carrito se guarda en `localStorage` para no perderse al recargar

### 5. Checkout (`/checkout`)
**Flujo Multi-paso**:

1. **Identificación**: Login o registro rápido
2. **Entrega**:
   - *Envío a Domicilio*: Formulario de dirección + Selección de zona
   - *Retiro en Sucursal*: Selección de sucursal
3. **Pago**:
   - *Mercado Pago*: Redirección a pasarela segura
   - *Efectivo/Transferencia*: Instrucciones de pago
4. **Confirmación**: Resumen final y botón de compra

**Validación**:
Antes de confirmar, se valida nuevamente el stock en el backend para asegurar disponibilidad.

### 8. Cuenta de Usuario (`/account`)
**Secciones**:
- **Perfil**: Datos personales, cambio de contraseña
- **Mis Compras**: Historial de pedidos con estado actual y **botón para descargar la Factura Fiscal en PDF**.
- **Direcciones**: Gestión de direcciones de envío guardadas
- **Favoritos**: Lista de deseos
- **Puntos**: Saldo de puntos de lealtad y movimientos

---

## Flujo de Autenticación

El sitio utiliza JWT almacenados en cookies seguras (HttpOnly) para la sesión.

1. **Registro**:
   - Formulario: Nombre, Email, Password, Confirmación
   - Backend envía email de bienvenida (sin verificación obligatoria para comprar, configurable)

2. **Login**:
   - Credenciales: Email + Password
   - Respuesta: Access Token (15 min) + Refresh Token (7 días, en cookie)

3. **Persistencia**:
   - Middleware de Next.js verifica el token en cada navegación a rutas protegidas (`/account`, `/checkout`)
   - Si el Access Token expira, se intenta renovar silenciosamente usando el Refresh Token

---

## Diseño Responsivo

El sitio sigue la filosofía **Mobile-First** utilizando TailwindCSS:

- **Móvil (< 640px)**:
  - Menú hamburguesa
  - Grilla de productos de 1 o 2 columnas
  - Botones de acción grandes (facilidad táctil)
  - Checkout simplificado

- **Tablet (640px - 1024px)**:
  - Grilla de 3 columnas
  - Navegación híbrida

- **Escritorio (> 1024px)**:
  - Mega-menú de categorías
  - Grilla de 4+ columnas
  - Filtros laterales siempre visibles

---

## SEO y Rendimiento

1. **Server-Side Rendering (SSR)**: Las páginas de productos y categorías se renderizan en el servidor para indexación óptima por Google.
2. **Descripciones Meta Dinámicas**: Cada producto genera sus propias etiquetas `<meta>` (título, descripción, imagen OG).
3. **Optimización de Imágenes**: Uso de `next/image` para WebP, lazy loading y dimensionamiento automático.
4. **Sitemap**: Generación automática de `sitemap.xml` con todos los productos y categorías.

---

**Siguiente**: [Referencia de API](./05-referencia-api.md)
