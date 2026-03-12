# Frontend Web (Customer-Facing)

## Overview

Public-facing e-commerce website for customers to browse products and make purchases.

**Tech Stack**:
- Next.js (App Router)
- React + TypeScript
- TailwindCSS + shadcn/ui
- Zustand (cart state)
- Axios (API client)

**Access**: `http://localhost:3001` (dev)

---

## Key Pages

### 1. Home (`/`)

**Sections**:
- Hero banner with CTA
- Featured products carousel
- Category grid
- Special offers/discounts
- Newsletter signup

**No authentication required**

---

### 2. Product Catalog (`/products`)

**Features**:
- Product grid with images
- Filters:
  - Category
  - Price range
  - Sort (price, newest, popular)
- Search bar
- Pagination

**API Call**:
```typescript
const { data: products } = useQuery({
  queryKey: ['products', filters],
  queryFn: () => axios.get('/api/products', { params: filters })
});
```

---

### 3. Product Details (`/products/[id]`)
**Features**:
- **Image Gallery**: Zoom and image carousel
- **Variant Selector**: Size/Color selection (verifies stock available in real-time)
- **Dynamic Pricing**: Shows base price and promotional price if existing
- **Add to Cart**: Validates real stock before adding to global state
- **Related Products**: Algorithm-based suggestions based on category

**Stock Management**:
Frontend proactively verifies the available branch stock of the selected variant before allowing the user to add it.

**Add to Cart Flow**:
```typescript
const addToCart = async () => {
  if (!user) {
    // Save to local storage for guests
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    cart.push({ skuId, quantity });
    localStorage.setItem('cart', JSON.stringify(cart));
  } else {
    // Save to database for logged-in users
    await axios.post('/api/cart', { skuId, quantity });
  }
};
```

---

### 4. Shopping Cart (`/cart`)

**Features**:
- List cart items with images
- Quantity adjustment (+/- buttons)
- Remove item
- Subtotal calculation
- Applied discounts shown
- "Proceed to Checkout" button

**Cart State** (Zustand):
```typescript
const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (item) => set((state) => {
    const existing = state.items.find(i => i.skuId === item.skuId);
    if (existing) {
      return { items: state.items.map(i => 
        i.skuId === item.skuId ? { ...i, quantity: i.quantity + 1 } : i
      )};
    }
    return { items: [...state.items, item] };
  }),
  removeItem: (skuId) => set((state) => ({
    items: state.items.filter(i => i.skuId !== skuId)
  })),
  clearCart: () => set({ items: [] })
}));
```

---

### 5. Checkout (`/checkout`)

**Multi-Step Wizard**:

**Step 1: Cart Review**
- Finalize quantities
- View subtotal & estimated total

**Step 2: Delivery Method**
- Pickup (LOCAL) vs. Home Delivery (DOMICILIO)
- If delivery → Select shipping zone

**Step 3: Address** (if delivery selected)
- Street, city, state, zip code
- Phone number

**Step 4: Payment Method**
- Efectivo (cash on delivery/pickup)
- Mercado Pago (online payment)
- Tarjeta (card on delivery)

**Step 5: Confirmation**
- Review order summary
- Apply coupon code (optional)
- Use points (if available)
- Terms & conditions checkbox
- Place Order button

**Checkout API Call**:
```typescript
const createOrder = async () => {
  const response = await axios.post('/api/sales/checkout', {
    items: cart.items,
    paymentType: selectedPaymentMethod,
    deliveryType: selectedDeliveryMethod,
    shippingAddress: deliveryType === 'DOMICILIO' ? address : null,
    couponCode: couponInput || null,
    pointsToUse: pointsToRedeem || 0
  });
  
  if (response.data.data.paymentLink) {
    // Redirect to Mercado Pago
    window.location.href = response.data.data.paymentLink;
  } else {
    // Show success message
    router.push(`/order-confirmation/${response.data.data.id}`);
  }
};
```

---

### 6. Order Confirmation (`/order-confirmation/[id]`)

**Displays**:
- Order ID
- Order status (PENDIENTE_PAGO or PAGADA)
- Total amount
- Payment method
- Delivery method
- Estimated delivery date
- "Track Order" link

---

### 7. Account Pages (Protected)

**Login Required**: Redirect to `/login` if not authenticated

#### My Orders (`/account/orders`)
- List all user's orders
- Filter by status
- View order details
- Download invoice

#### Profile (`/account/profile`)
- Edit name, phone, address
- Change password
- View points balance

#### Favorites (`/account/favorites`)
- Products marked as favorites
- Quick add to cart

---

## Authentication Flow

### Login (`/login`)

```typescript
const login = async (credentials: { email: string; password: string }) => {
  const { data } = await axios.post('/api/auth/login', credentials);
  
  // Save tokens
  useAuthStore.getState().login(data.data.user, {
    accessToken: data.data.accessToken,
    refreshToken: data.data.refreshToken
  });
  
  // Redirect to home or previous page
  router.push(redirectTo || '/');
};
```

### Register (`/register`)

**Fields**:
- Name
- Email
- Password (min 6 chars)
- Confirm Password

**Auto-login after registration**

---

## Responsive Design

**Breakpoints** (TailwindCSS):
- `sm:` → 640px (Mobile landscape)
- `md:` → 768px (Tablet)
- `lg:` → 1024px (Desktop)
- `xl:` → 1280px (Large desktop)

**Mobile-First Approach**:
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
  {/* 1 column on mobile, 2 on tablet, 4 on desktop */}
</div>
```

---

## SEO Optimization

**Metadata** (Next.js):
```typescript
// app/product/[id]/page.tsx
export async function generateMetadata({ params }) {
  const product = await fetchProduct(params.id);
  return {
    title: `${product.name} | MyStore`,
    description: product.description,
    openGraph: {
      images: [product.image]
    }
  };
}
```

**Semantic HTML**:
- `<article>` for product cards
- `<nav>` for navigation
- `<h1>` for page titles (one per page)

---

**Next**: [API Reference](./05-api-reference.md) | [Architecture](./02-architecture.md)
