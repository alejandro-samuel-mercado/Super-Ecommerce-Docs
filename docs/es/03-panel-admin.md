# Panel de Administración

## Descripción General

Interfaz de administración construida con Next.js 16 + React 19 para gestionar la plataforma e-commerce.

**Acceso**: `http://localhost:3000` (dev) | Las rutas protegidas requieren autenticación

**Tecnologías Clave**:
- Next.js 16.1.6 (App Router)
- React 19.2.3
- TypeScript
- TailwindCSS + shadcn/ui
- Zustand (estado del cliente)
- TanStack Query (estado del servidor)

---

## Módulos Principales

### 1. Dashboard (`/management`)
**Ruta**: `/management/page.tsx`

**Funcionalidades**:
- Estadísticas de ventas (hoy, semana, mes)
- Alertas de stock bajo
- Órdenes recientes
- Acciones rápidas (nueva venta, nuevo producto)

**Permisos**: Todos los usuarios autenticados

---

### 2. Productos (`/management/products`)

**Rutas**:
- `/management/products` - Lista de productos con búsqueda/filtros
- `/management/products/[id]` - Detalles y edición del producto
- `/management/products/new` - Crear producto

**Componentes Clave**:
- `ProductForm.tsx` - Formulario de creación/edición con subida de imágenes
- `ProductTable.tsx` - Tabla de datos con ordenamiento y paginación
- `SKUManager.tsx` - Gestión de variantes del producto

**Permisos**: ADMIN, SUPER_ADMIN

**Llamadas API**:
```typescript
// services/product.service.ts
async getAll(filters?: { search?: string; categoryId?: number }) {
  const { data } = await axios.get('/api/products', { params: filters });
  return data.data;
}

async create(product: CreateProductDTO) {
  // Subir imagen a Cloudinary primero
  const imageUrl = await uploadImage(product.image);
  const { data } = await axios.post('/api/products', { ...product, image: imageUrl });
  return data.data;
}
```

---

### 3. Ventas (`/management/sales`)

**Funcionalidades**:
- Historial de ventas con filtros (fecha, estado, sucursal)
- Popup de detalles de venta
- Actualizar estado de venta (PENDIENTE → PAGADA → ENVIADA → COMPLETADA)
- Generar factura PDF

**Permisos**: ADMIN, SUPER_ADMIN, EMPLEADO

**Componente Clave**:
```tsx
// Tabla de ventas con badges de estado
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

### 4. Inventario (`/management/stock-control`)

**Funcionalidades**:
- Niveles de stock por sucursal
- Alertas de stock bajo
- Ajustes de stock (correcciones manuales)
- Historial de movimientos de stock

**Permisos**: ADMIN, SUPER_ADMIN

**Flujo de Ajuste de Stock**:
1. Navegar a **Control de Stock**.
2. Seleccionar la sucursal deseada.
3. Localizar el producto y hacer clic en el ícono de **Ajuste** (engranaje) en la columna de Acciones.
4. Ingresar la nueva cantidad total de stock.
5. Confirmar → El sistema calcula la diferencia, actualiza el inventario y crea automáticamente un registro en `StockMovement` con tipo `AJUSTE_MANUAL`.
6. Una entrada centralizada también se registra en el **Log de Auditoría** para mayor trazabilidad.

---

### 5. Punto de Venta (`/sales/pos`)

**Ruta**: `/sales/pos/page.tsx`

**Funcionalidades**:
- Búsqueda de productos por nombre/escáner de código de barras
- Agregar al carrito con selección de variante
- Aplicar descuentos automáticamente
- Seleccionar método de pago
- Imprimir ticket

**Permisos**: ADMIN, SUPER_ADMIN, EMPLEADO

**Flujo de Trabajo**:
```
1. Seleccionar cliente (opcional - por defecto cuenta POS)
2. Escanear/buscar productos → Agregar al carrito
3. Revisar carrito (descuentos aplicados automáticamente)
4. Seleccionar método de pago (EFECTIVO, TARJETA, etc.)
5. Confirmar venta
6. Imprimir ticket térmico nativo 80mm (descarga PDF)
```

---

### 6. Contenido Web (CMS) (`/management/content`)

**Propósito**: Gestión visual de la experiencia B2C (Frontend)
- Gestión de Banners Promocionales y Cintas (Marquees)
- Gestor de Artículos de Blog SEO-Friendly
- Administración de Preguntas Frecuentes (FAQs) Dinámicas

**Permisos**: ADMIN, SUPER_ADMIN

---

### 7. Centro de Atención al Cliente (CX Inbox) (`/management/chat`)

**Propósito**: Soporte en tiempo real estilo Zendesk
- Sockets bi-direccionales con los clientes en la web
- Configuración de Respuestas Rápidas Automáticas (Chatbots AI)
- Recepción de historial del carrito junto al mensaje

**Permisos**: ADMIN, SUPER_ADMIN, EMPLEADO

---

### 8. Transferencias (`/management/transfers`)

**Propósito**: Mover stock entre sucursales

**Flujo**:
1. Crear transferencia (seleccionar sucursal origen y destino)
2. Agregar items (SKU + cantidad)
3. Enviar → Estado: PENDIENTE
4. Sucursal destino recibe → Estado: COMPLETADA
5. Stock ajustado automáticamente en ambas sucursales

**Permisos**: ADMIN, SUPER_ADMIN

---

### 7. Compras (`/management/purchases`)

**Propósito**: Crear órdenes de compra a proveedores

**Funcionalidades**:
- Crear OC con selección de proveedor
- Agregar items (SKU + cantidad + costo)
- Seguir estado de OC (PENDIENTE → RECIBIDA)
- Recibir OC → Auto-incrementar stock

**Permisos**: ADMIN, SUPER_ADMIN

---

### 8. Proveedores (`/management/suppliers`)

**Operaciones CRUD**:
- Crear proveedor (nombre, email, teléfono, dirección)
- Vincular SKUs con proveedores y precios de costo
- Ver historial de compras por proveedor
- Gestionar pagos a proveedores

**Permisos**: ADMIN, SUPER_ADMIN

---

### 9. Descuentos (`/management/discounts`)

**Tipos**:
- **Por producto**: Descuento en productos específicos
- **Por categoría**: Descuento en todos los productos de una categoría
- **Por método de pago**: Descuento por EFECTIVO, TARJETA, etc.
- **Por cantidad**: "Comprá 3 y obtené 10% de descuento"
- **Por monto mínimo**: "Gastá $500 y obtené 15% de descuento"

**Sistema de Prioridad**: Producto > Categoría > Global

**Permisos**: ADMIN, SUPER_ADMIN

---

### 10. Cupones (`/management/coupons`)

**Funcionalidades**:
- Crear códigos de cupón (ej: "VERANO2026")
- Tipos: PORCENTAJE (ej: 20%) o FIJO (ej: $50 de descuento)
- Restricciones:
  - Monto mínimo de compra
  - Usos máximos por cliente
  - Usos totales máximos
  - Fecha de expiración
- Seguimiento de estadísticas de uso

**Permisos**: ADMIN, SUPER_ADMIN

---

### 11. Envíos (`/management/shipping`)

**Propósito**: Configurar zonas y costos de envío

**Estructura**:
- Crear zonas (ej: "Centro", "Zona Sur")
- Establecer costo base para cada zona
- Opcional: niveles de precio por peso

**Permisos**: ADMIN, SUPER_ADMIN

---

### 12. Usuarios (`/management/users`)

**Funcionalidades**:
- Listar todos los usuarios con filtro por rol
- Cambiar roles de usuario (CLIENTE ↔ EMPLEADO ↔ ADMIN)
- Suspender/reactivar cuentas
- Ver historial de compras del usuario
- Asignar usuarios a sucursales

**Permisos**: Solo SUPER_ADMIN

---

### 13. Categorías (`/management/categories`)

**Funcionalidades**:
- Árbol jerárquico de categorías (relaciones padre-hijo)
- Crear, editar, eliminar categorías
- Asignar ícono y descripción
- Gestionar metadatos SEO

**Permisos**: ADMIN, SUPER_ADMIN

---

### 14. Reportes (`/management/reports`)

**Reportes Disponibles**:
- Ventas por día/semana/mes
- Productos más vendidos
- Items con stock bajo
- Historial de compras de clientes
- Rendimiento de empleados (cantidad de ventas)

**Opciones de Exportación**: PDF, CSV

**Permisos**: ADMIN, SUPER_ADMIN

---

### 15. Configuración (`/management/settings`)

El centro de gestión centralizado para el comportamiento global del sistema.

**Permisos**: Restringido únicamente a **SUPER_ADMIN**.

**Pestañas y Ajustes**:

#### Identidad y Contacto
- **Nombre de la Tienda**: Nombre visible utilizado en toda la plataforma y en los correos electrónicos.
- **Información de Contacto**: Correo electrónico público, número de teléfono y dirección física de la sede central.
- **Redes Sociales**: Enlaces a perfiles de Facebook, Instagram y Twitter/X.
- **Modo Mantenimiento**: Interruptor para desactivar temporalmente la web del cliente mientras se realizan actualizaciones.

#### Finanzas y Pagos
- **Tasa de Impuestos**: Porcentaje de impuesto global (ej: 21.00) que se añade automáticamente a los cálculos de ventas.
- **Símbolo de Moneda**: El símbolo utilizado para todos los precios (por defecto: "$").
- **Métodos de Pago**: Activar/desactivar qué métodos de pago son aceptados (Efectivo, Tarjeta, Transferencia Bancaria, Mercado Pago).
- **Facturación**: Activar/desactivar la generación automática de facturas PDF por cada venta.

#### Inventario y Logística
- **Umbral de Stock Bajo**: Valor global por defecto para disparar alertas de "stock bajo" (modificable a nivel de SKU).
- **Prevenir Ventas sin Stock**: Si está activado, el sistema impide vender items con stock en cero.
- **Stock de Seguridad Web**: Un valor de "colchón"; si el stock llega a este nivel, el producto se oculta de la web para priorizar las ventas en tienda física.
- **Unidades de Medida Personalizadas**: Definir unidades a medida (ej: "Mts", "Kg", "Packs") para productos específicos.

#### Sistema de Puntos de Lealtad
- **Activar Puntos**: Interruptor global para todo el motor de puntos.
- **Tasa de Ganancia**: Cuántos puntos se ganan por unidad de moneda gastada (ej: 0.1 punto por cada $1).
- **Tasa de Canje**: El valor monetario de 1 punto cuando se usa como descuento (ej: 1 punto = $1).
- **Interruptor de Canje**: Activar/desactivar la posibilidad de que los clientes paguen con puntos.

#### Logística y Envío
- **Activar Envíos**: Interruptor global para las opciones de entrega a domicilio.
- **Umbral de Envío Gratis**: Monto mínimo de compra para calificar para envío sin costo.
- **Zonas de Envío**: Gestionar áreas de entrega y sus costos de tarifa plana.

#### Contenido Visual e Interfaz (UI)
- **Logo**: Subir y gestionar el logo de la tienda.
- **Texto de Marquesina**: Un texto de notificación deslizante que se muestra en la parte superior de la web del cliente.
- **Banners y Anuncios**: Gestionar el banner principal y las imágenes/textos publicitarios promocionales.
- **Horarios de Apertura**: Estandarizar los horarios de la tienda para cada día de la semana.

#### Interruptores de Módulos
- **Activar Sucursales**: Activar/desactivar el soporte multi-sucursal.
- **Activar Transferencias**: Activar/desactivar transferencias de stock entre sucursales.
- **Activar Eventos**: Activar/desactivar el motor de eventos promocionales.

**Permisos**: Solo SUPER_ADMIN

---

### 16. Auditoría Global (`/management/system/audit`)

**Propósito**: Registro centralizado e inmutable de todas las acciones administrativas críticas.

**Funcionalidades**:
- Historial cronológico de cambios en: Categorías, Cupones, Descuentos, Stock, Proveedores y Configuración.
- Detalles del responsable: Nombre y email del administrador.
- Detalles técnicos: Acción realizada, IP de origen y "diff" de los cambios (valores previos vs nuevos).
- Buscador integrado para filtrar por tipo de acción o administrador.

**Permisos**: ADMIN, SUPER_ADMIN

---

### 17. Alertas del Sistema (`/management/system/alerts`)

**Propósito**: Monitoreo proactivo de errores internos y excepciones del servidor.

**Funcionalidades**:
- Listado paginado de errores técnicos (ErrorLog).
- Filtros por severidad (CRITICAL, HIGH, MEDIUM, LOW) y rango de fechas.
- Ordenación dinámica por fecha o número de ocurrencias.
- Diálogo de detalles con visualización de Traza de Error (Stack Trace) y contexto JSON.
- Acción de "Resolver" para seguimiento de incidentes.

**Permisos**: ADMIN, SUPER_ADMIN

---

## Gestión de Estado

### Stores de Zustand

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
// Almacena configuración del sistema (tasa de impuestos, settings de puntos, etc.)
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
// Carrito temporal para POS
export const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (sku, quantity) => set((state) => ({
    items: [...state.items, { sku, quantity }]
  })),
  clearCart: () => set({ items: [] })
}));
```

---

### TanStack Query (Estado del Servidor)

**Ejemplo** (Lista de Productos):
```typescript
// En componente de página
const { data: products, isLoading } = useQuery({
  queryKey: ['products', filters],
  queryFn: () => productService.getAll(filters),
  staleTime: 5 * 60 * 1000 // Caché 5 minutos
});

// Mutación para crear producto
const createMutation = useMutation({
  mutationFn: (product) => productService.create(product),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    toast.success('¡Producto creado!');
  }
});
```

---

## Matriz de Permisos

| Módulo | SUPER_ADMIN | ADMIN | EMPLEADO | CLIENTE |
|--------|-------------|-------|----------|---------|
| Dashboard | ✅ | ✅ | ✅ | ❌ |
| Productos | ✅ | ✅ | ❌ | ❌ |
| Historial Ventas | ✅ | ✅ | ✅ | ❌ |
| POS | ✅ | ✅ | ✅ | ❌ |
| Inventario | ✅ | ✅ | ❌ | ❌ |
| Transferencias | ✅ | ✅ | ❌ | ❌ |
| Compras | ✅ | ✅ | ❌ | ❌ |
| Proveedores | ✅ | ✅ | ❌ | ❌ |
| Descuentos | ✅ | ✅ | ❌ | ❌ |
| Cupones | ✅ | ✅ | ❌ | ❌ |
| Envíos | ✅ | ✅ | ❌ | ❌ |
| Usuarios | ✅ | ❌ | ❌ | ❌ |
| Categorías | ✅ | ✅ | ❌ | ❌ |
| Reportes | ✅ | ✅ | ❌ | ❌ |
| Alertas Sistema | ✅ | ✅ | ❌ | ❌ |
| Configuración | ✅ | ❌ | ❌ | ❌ |

---

## Validación de Formularios (Zod + React Hook Form)

**Ejemplo** (Formulario de Producto):
```typescript
const productSchema = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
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

## Componentes UI (shadcn/ui)

**Componentes Clave Utilizados**:
- `Button` - Todas las acciones
- `Input`, `Textarea`, `Select` - Campos de formulario
- `Dialog` - Modales (formularios de crear/editar)
- `Table`, `DataTable` - Listados
- `Badge` - Indicadores de estado
- `Card` - Contenedores de contenido
- `Tabs` - Páginas multi-sección
- `Popover` - Menús contextuales
- `Toast` - Notificaciones

**Patrón DataTable** (Reutilizable):
```tsx
<DataTable
  columns={[
    { header: 'Nombre', accessorKey: 'name' },
    { header: 'Acciones', cell: (row) => (
      <>
        <Button onClick={() => edit(row.id)}>Editar</Button>
        <Button variant="destructive" onClick={() => delete(row.id)}>Eliminar</Button>
      </>
    )}
  ]}
  data={data}
  searchKey="name"
/>
```

---

**Siguiente**: [Web del Cliente](./04-web-cliente.md) | [Referencia API](./05-referencia-api.md)
