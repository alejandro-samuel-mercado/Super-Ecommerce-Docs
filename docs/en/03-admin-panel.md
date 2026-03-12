# Admin Panel

## Overview

Next.js 16 + React 19 admin interface for managing the e-commerce platform.

**Access**: `http://localhost:3000` (dev) | Protected routes require authentication

**Key Technologies**:
- Next.js 16.1.6 (App Router)
- React 19.2.3
- TypeScript
- TailwindCSS + shadcn/ui
- Zustand (client state)
- TanStack Query (server state)

---

## Main Modules

### 1. Dashboard (`/management`)
**Path**: `/management/page.tsx`

**Features**:
- Sales statistics (today, week, month)  
- Low stock alerts
- Recent orders
- Quick actions (new sale, new product)

**Permissions**: All authenticated users

---

### 2. Products (`/management/products`)

**Routes**:
- `/management/products` - Product list with search/filters
- `/management/products/[id]` - Product details & edit
- `/management/products/new` - Create product

**Key Components**:
- `ProductForm.tsx` - Create/Edit form with image upload
- `ProductTable.tsx` - Data table with sorting & pagination
- `SKUManager.tsx` - Manage product variants

**Permissions**: ADMIN, SUPER_ADMIN

**API Calls**:
```typescript
// services/product.service.ts
async getAll(filters?: { search?: string; categoryId?: number }) {
  const { data } = await axios.get('/api/products', { params: filters });
  return data.data;
}

async create(product: CreateProductDTO) {
  // Upload image to Cloudinary first
  const imageUrl = await uploadImage(product.image);
  const { data } = await axios.post('/api/products', { ...product, image: imageUrl });
  return data.data;
}
```

---

### 3. Sales (`/management/sales`)

**Features**:
- Sales history with filters (date, status, branch)
- Sale details popup
- Update sale status (PENDIENTE → PAGADA → ENVIADA → COMPLETADA)
- Generate invoice PDF

**Permissions**: ADMIN, SUPER_ADMIN, EMPLEADO

**Key Component**:
```tsx
// Sales table with status badges
<DataTable
  columns={[
    { header: 'ID', accessorKey: 'id' },
    { header: 'Cliente', accessorKey: 'user.name' },
    { header: 'Total', accessorKey: 'total', cell: (row) => formatCurrency(row.total) },
    { header: 'Estado', accessorKey: 'status', cell: (row) => <Badge>{row.status}</Badge> }
  ]}
  data={sales}
/>
```

---

### 4. Inventory (`/management/stock-control`)

**Features**:
- Stock levels per branch
- Low stock alerts
- Stock adjustments (manual corrections)
- Stock movement history

**Permissions**: ADMIN, SUPER_ADMIN

**Stock Adjustment Flow**:
1. Navigate to **Stock Control**.
2. Select the desired branch.
3. Locate the product and click the **Adjust** (gear) icon in the Actions column.
4. Enter the new total stock quantity.
5. Confirm → The system calculates the difference, updates inventory, and automatically creates a `StockMovement` entry with type `AJUSTE_MANUAL`.
6. A centralized entry is also recorded in the **Audit Logs** for full traceability.

---

### 5. Point of Sale (`/sales/pos`)

**Path**: `/sales/pos/page.tsx`

**Features**:
- Product search by name/barcode scanner
- Add to cart with variant selection
- Apply discounts automatically
- Select payment method
- Print receipt

**Permissions**: ADMIN, SUPER_ADMIN, EMPLEADO

**Workflow**:
```
1. Select customer (optional - defaults to POS account)
2. Scan/search products → Add to cart
3. Review cart (discounts applied automatically)
4. Select payment method (CASH, CARD, etc.)
5. Confirm sale
6. Print native 80mm thermal ticket (PDF download)
```

---

### 6. Web Content (CMS) (`/management/content`)

**Purpose**: Visual management of the B2C experience (Frontend)
- Management of Promotional Banners and Marquee Tapes
- SEO-Friendly Blog Articles Manager
- Dynamic Frequently Asked Questions (FAQs) Administration

**Permissions**: ADMIN, SUPER_ADMIN

---

### 7. Customer Support Center (CX Inbox) (`/management/chat`)

**Purpose**: Real-time Zendesk-style support
- Bi-directional sockets with clients on the web
- Quick Actions and Automated Bot Replies Configurator
- Client cart history injected into the chat context

**Permissions**: ADMIN, SUPER_ADMIN, EMPLEADO

---

### 8. Transfers (`/management/transfers`)

**Purpose**: Move stock between branches

**Flow**:
1. Create transfer (select origin & destination branches)
2. Add items (SKU + quantity)
3. Submit → Status: PENDIENTE
4. Destination branch receives → Status: COMPLETADA
5. Stock automatically adjusted in both branches

**Permissions**: ADMIN, SUPER_ADMIN

---

### 7. Purchases (`/management/purchases`)

**Purpose**: Create purchase orders to suppliers

**Features**:
- Create PO with supplier selection
- Add items (SKU + quantity + cost)
- Track PO status (PENDIENTE → RECIBIDA)
- Receive PO → Auto-increment stock

**Permissions**: ADMIN, SUPER_ADMIN

---

### 8. Suppliers (`/management/suppliers`)

**CRUD Operations**:
- Create supplier (name, email, phone, address)
- Link SKUs to suppliers with cost prices
- View purchase history per supplier
- Manage supplier payments

**Permissions**: ADMIN, SUPER_ADMIN

---

### 9. Discounts (`/management/discounts`)

**Types**:
- **Product-specific**: Discount on specific products
- **Category-wide**: Discount on all products in category
- **Payment method**: Discount for EFECTIVO, TARJETA, etc.
- **Quantity-based**: "Buy 3, get 10% off"
- **Minimum amount**: "Spend $500, get 15% off"

**Priority System**: Product > Category > Global

**Permissions**: ADMIN, SUPER_ADMIN

---

### 10. Coupons (`/management/coupons`)

**Features**:
- Create coupon codes (e.g., "VERANO2026")
- Types: PERCENTAGE (e.g., 20%) or FIXED (e.g., $50 off)
- Constraints:
  - Minimum purchase amount
  - Max uses per customer
  - Max total uses
  - Expiration date
- Track usage statistics

**Permissions**: ADMIN, SUPER_ADMIN

---

### 11. Shipping (`/management/shipping`)

**Purpose**: Configure shipping zones & costs

**Structure**:
- Create zones (e.g., "Centro", "Zona Sur")
- Set base cost for each zone
- Optional: weight-based pricing tiers

**Permissions**: ADMIN, SUPER_ADMIN

---

### 12. Users (`/ management/users`)

**Features**:
- List all users with role filter
- Change user roles (CLIENTE ↔ EMPLEADO ↔ ADMIN)
- Suspend/reactivate accounts
- View user purchase history
- Assign users to branches

**Permissions**: SUPER_ADMIN only

---

### 13. Categories (`/management/categories`)

**Features**:
- Hierarchical category tree (parent-child relationships)
- Create, edit, delete categories
- Assign icon & description
- Manage SEO metadata

**Permissions**: ADMIN, SUPER_ADMIN

---

### 14. Reports (`/management/reports`)

**Available Reports**:
- Sales by day/week/month
- Best-selling products
- Low stock items
- Customer purchase history
- Employee performance (sales count)

**Export Options**: PDF, CSV

**Permissions**: ADMIN, SUPER_ADMIN

---

### 15. Configuration (`/management/settings`)

The centralized management hub for global system behavior.

**Permissions**: Restricted to **SUPER_ADMIN** only.

**Tabs and Settings**:

#### Identity & Contact
- **Store Name**: Display name used throughout the platform and in emails.
- **Contact Info**: Public email, phone number, and physical headquarters address.
- **Social Networks**: Links to Facebook, Instagram, and Twitter/X profiles.
- **Maintenance Mode**: Toggle to temporarily disable the customer web while performing updates.

#### Financial & Payment
- **Tax Rate**: Global tax percentage (e.g., 21.00) automatically added to sales calculations.
- **Currency Symbol**: The symbol used for all prices (default: "$").
- **Payment Methods**: Toggle which payment methods are accepted (Cash, Card, Bank Transfer, Mercado Pago).
- **Invoicing**: Toggle automatic PDF generation for sales.

#### Inventory & Logistics
- **Low Stock Threshold**: Global default for when to trigger "low stock" alerts (overrideable at SKU level).
- **Prevent Stockout**: If enabled, prevents the system from selling items with zero stock.
- **Web Safety Stock**: A "cushion" value; if stock reaches this level, the product is hidden from the web to prioritize physical store sales.
- **Custom Measurement Units**: Define custom units (e.g., "Mts", "Kg", "Packs") for specific products.

#### Loyalty Points System
- **Enable Points**: Global toggle for the entire points engine.
- **Earning Rate**: How many points are earned per currency unit spent (e.g., 0.1 point per $1).
- **Redemption Rate**: The monetary value of 1 point when used as a discount (e.g., 1 point = $1).
- **Redemption Toggle**: Enable/disable the ability for customers to pay with points.

#### Logistics & Delivery
- **Enable Shipping**: Global toggle for home delivery options.
- **Free Shipping Threshold**: Minimum order amount to qualify for free shipping.
- **Shipping Zones**: Manage delivery areas and their flat-rate costs.

#### Visual Content & UI
- **Logo**: Upload and manage the store logo.
- **Marquee Text**: A sliding notification text displayed at the top of the customer web.
- **Banners & Ads**: Manage the main hero banner and promotional ad images/text.
- **Opening Hours**: Standardize store hours for each day of the week.

#### Module Toggles
- **Enable Branches**: Toggle multi-sucursal support.
- **Enable Transfers**: Toggle stock transfers between branches.
- **Enable Events**: Toggle the promotional events engine.

**Permissions**: SUPER_ADMIN only

---

### 16. Global Audit Logs (`/management/system/audit`)

**Purpose**: Centralized and immutable registry of all critical administrative actions.

**Features**:
- Chronological history of changes in: Categories, Coupons, Discounts, Stock, Suppliers, and Configuration.
- Responsibility details: Admin name and email.
- Technical details: Action performed, source IP, and "diff" of changes (previous vs. new values).
- Integrated search to filter by action type or administrator.

**Permissions**: ADMIN, SUPER_ADMIN

---

### 17. System Alerts (`/management/system/alerts`)

**Purpose**: Proactive monitoring of internal errors and server exceptions.

**Features**:
- Paginated listing of technical errors (ErrorLog).
- Filters by severity (CRITICAL, HIGH, MEDIUM, LOW) and date range.
- Dynamic sorting by date or number of occurrences.
- Details dialog with Stack Trace visualization and JSON context.
- "Resolve" action for incident tracking.

**Permissions**: ADMIN, SUPER_ADMIN

---

## State Management

### Zustand Stores

**authStore.ts**:
```typescript
interface AuthState {
  user: User | null;
  accessToken: string | null;
  login: (user: User, tokens: Tokens) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist((set) => ({
    user: null,
    accessToken: null,
    login: (user, tokens) => set({ user, accessToken: tokens.accessToken }),
    logout: () => set({ user: null, accessToken: null })
  }), { name: 'auth-storage' })
);
```

**configStore.ts**:
```typescript
// Stores system configuration (tax rate, points settings, etc.)
export const useConfigStore = create<ConfigState>((set) => ({
  config: null,
  fetchConfig: async () => {
    const config = await configService.get();
    set({ config });
  }
}));
```

**cartStore.ts** (POS):
```typescript
// Temporary cart for POS
export const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (sku, quantity) => set((state) => ({
    items: [...state.items, { sku, quantity }]
  })),
  clearCart: () => set({ items: [] })
}));
```

---

### TanStack Query (Server State)

**Example** (Product List):
```typescript
// In page component
const { data: products, isLoading } = useQuery({
  queryKey: ['products', filters],
  queryFn: () => productService.getAll(filters),
  staleTime: 5 * 60 * 1000 // Cache 5 minutes
});

// Mutation for creating product
const createMutation = useMutation({
  mutationFn: (product) => productService.create(product),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    toast.success('Product created!');
  }
});
```

---

## Permission Matrix

| Module | SUPER_ADMIN | ADMIN | EMPLEADO | CLIENTE |
|--------|-------------|-------|----------|---------|
| Dashboard | ✅ | ✅ | ✅ | ❌ |
| Products | ✅ | ✅ | ❌ | ❌ |
| Sales History | ✅ | ✅ | ✅ | ❌ |
| POS | ✅ | ✅ | ✅ | ❌ |
| Inventory | ✅ | ✅ | ❌ | ❌ |
| Transfers | ✅ | ✅ | ❌ | ❌ |
| Purchases | ✅ | ✅ | ❌ | ❌ |
| Suppliers | ✅ | ✅ | ❌ | ❌ |
| Discounts | ✅ | ✅ | ❌ | ❌ |
| Coupons | ✅ | ✅ | ❌ | ❌ |
| Shipping | ✅ | ✅ | ❌ | ❌ |
| Users | ✅ | ❌ | ❌ | ❌ |
| Categories | ✅ | ✅ | ❌ | ❌ |
| Reports | ✅ | ✅ | ❌ | ❌ |
| System Alerts | ✅ | ✅ | ❌ | ❌ |
| Config | ✅ | ❌ | ❌ | ❌ |

---

## Form Validation (Zod + React Hook Form)

**Example** (Product Form):
```typescript
const productSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().optional(),
  categoryId: z.number().int().positive(),
  basePrice: z.number().positive(),
  image: z.instanceof(File).optional()
});

function ProductForm() {
  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema)
  });
  
  const onSubmit = async (data: ProductFormData) => {
    await productService.create(data);
  };
  
  return <form onSubmit={form.handleSubmit(onSubmit)}>...</form>;
}
```

---

## UI Components (shadcn/ui)

**Key Components Used**:
- `Button` - All actions
- `Input`, `Textarea`, `Select` - Form fields
- `Dialog` - Modals (create/edit forms)
- `Table`, `DataTable` - Listings
- `Badge` - Status indicators
- `Card` - Content containers
- `Tabs` - Multi-section pages
- `Popover` - Contextual menus
- `Toast` - Notifications

**DataTable Pattern** (Reusable):
```tsx
<DataTable
  columns={[
    { header: 'Name', accessorKey: 'name' },
    { header: 'Actions', cell: (row) => (
      <>
        <Button onClick={() => edit(row.id)}>Edit</Button>
        <Button variant="destructive" onClick={() => delete(row.id)}>Delete</Button>
      </>
    )}
  ]}
  data={data}
  searchKey="name"
/>
```

---

**Next**: [Frontend Web](./04-frontend-web.md) | [API Reference](./05-api-reference.md)
