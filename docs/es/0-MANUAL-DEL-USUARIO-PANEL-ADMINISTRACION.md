# Manual de Operaciones: Panel Administrativo

Este manual es la guía definitiva para la gestión operativa de su negocio a través del panel administrativo. Está diseñado para administradores y empleados, facilitando la toma de decisiones y el control total de la plataforma.

---

## 4. Panel Administrativo – Guía Completa

### 👤 Usuarios
El módulo de usuarios permite gestionar quién tiene acceso al sistema y qué acciones puede realizar.
- **Cómo crear**: Diríjase a "Gestión de Usuarios", haga clic en "Nuevo Usuario", complete el nombre, email, contraseña y elija una sucursal asignada.
- **Cómo editar**: En la tabla de usuarios, use el icono de lápiz para modificar datos o cambiar el rol.
- **Cómo eliminar**: Use el icono de papelera. El sistema solicitará confirmación para evitar borrados accidentales.
- **Permisos**:
  - **Super Admin**: Control total de configuración y finanzas.
  - **Admin**: Gestión operativa completa (productos, ventas, stock).
  - **Empleado**: Acceso limitado a ventas y consultas básicos.
  - **Cliente**: Perfiles de compradores finales (solo lectura desde admin).

### 📦 Productos
El corazón de su catálogo comercial.
- **Creación**: En "Productos", use "Nuevo Producto". Defina nombre, marca y descripción.
- **Imágenes**: Puede subir múltiples fotos por producto. Se recomienda usar fondos claros para mejor visualización.
- **Precio y Stock**: Establezca el precio base y la cantidad disponible por sucursal.
- **Desactivar**: Si un producto no debe mostrarse temporalmente, desmarque la casilla "Activo" en lugar de eliminarlo para conservar su historial.

### 🏷️ Categorías
- **Organización**: Estructure sus productos por familias (ej: Almacén, Bebidas, Limpieza). Esto facilita enormemente la búsqueda del cliente en la web.

### 🤝 Proveedores y Compras
Gestione el abastecimiento de su mercadería.
- **Registro**: Guarde datos de contacto, CUIT y dirección de sus proveedores.
- **Orden de Compra**: Documente qué está pidiendo. Una orden pasa por estados: *Borrador* -> *Confirmada* -> *Recibida*.
- **Pagos**: Registre cuándo y cuánto pagó a sus proveedores para llevar un control financiero sano.

### 💰 Ventas
- **Registro**: El sistema registra automáticamente las ventas de la web. Para ventas presenciales, use el botón "Nueva Venta" que abre la terminal de punto de venta.
- **Anulación**: Si una venta fue un error, puede anularla desde los detalles para que el stock vuelva a reponerse automáticamente.
- **Limpieza Automática (Cron)**: Para proteger su inventario, el sistema reserva los productos durante 30 minutos cuando un cliente inicia el pago en la web. Si el pago no se completa en ese tiempo, el sistema cancela la orden y libera el stock automáticamente. Estas acciones aparecerán en el "Historial de Auditoría" bajo el usuario **SYSTEM**.

### 🎟️ Descuentos y Cupones
Optimice sus ventas con promociones.
- **Cómo crear**: Defina un código (ej: BIENVENIDA), elija si es un descuento de monto fijo o un porcentaje.
- **Vigencia**: Establezca fechas de inicio y fin para que la promoción se desactive sola.

### 🚚 Envíos y Configuración
- **Métodos**: Configure si acepta retiro en sucursal o envío a domicilio.
- **Impuestos y Moneda**: Defina el IVA aplicable y el símbolo monetario de su región.
- **Mantenimiento**: Use el interruptor global para cerrar la tienda durante inventarios generales o actualizaciones importantes.

### 🚨 Alertas del Sistema
Monitoreo técnico y estado de salud de la plataforma.
- **Visualización**: Diríjase a "Sistema" -> "Alertas". Aquí verá todos los errores técnicos detectados por el servidor.
- **Filtros Avanzados**: Puede filtrar por **Severidad** (Crítica, Alta, Media, Baja), **Rango de Fechas** y **Estado** (Pendientes/Resueltos).
- **Detalles**: Haga clic en "Detalles" para ver el mensaje técnico completo y la traza del error (stack trace) que ayuda a los desarrolladores a diagnosticar problemas.
- **Resolución**: Una vez solucionado un problema técnico, márquelo como "Resuelto" para limpiar la lista de pendientes.

---

## 5. Flujo Completo de Operaciones

### 🔄 Flujo de Venta (Perspectiva General)
```mermaid
graph TD
    A["Cliente selecciona producto"] --> B["Agrega al carrito"]
    B --> C{"¿Tiene cupón?"}
    C -- Sí --> D["Aplica descuento"]
    C -- No --> E["Selecciona envío/retiro"]
    D --> E
    E --> F["Realiza pago seguro"]
    F --> G["Sistema descuenta stock automáticamente"]
    G --> H["Se genera comprobante y aviso de orden"]
```

### 📦 Flujo de Compra a Proveedor
1. **Crear Orden**: Se seleccionan los productos y cantidades deseadas.
2. **Confirmar**: Se envía el pedido al proveedor.
3. **Recepción**: Al llegar la mercadería, se marca como "Recibida".
4. **Actualización de Stock**: El sistema suma automáticamente las cantidades al inventario de la sucursal elegida.

---

## 6. Manejo de Errores

| Problema | Causa Posible | Solución Sugerida |
| :--- | :--- | :--- |
| **Pago fallido** | Tarjeta rechazada o error de conexión. | Pedir al cliente que reintente o use otro método. La orden quedará como "Pendiente". |
| **Stock no descuenta** | Error en la sincronización. | Verifique en "Control de Stock" si el producto tiene stock asignado a esa sucursal. |
| **Modo Mantenimiento activo** | Olvido de desactivación. | Entre a Configuración -> Características y apague el modo mantenimiento. |

---

## 7. Buenas Prácticas

1. **Organización**: Mantenga categorías claras. Un catálogo ordenado vende un 30% más.
2. **Stock**: Realice auditorías periódicas usando la tabla de "Control de Stock" para asegurar que lo físico coincida con lo digital.
3. **Promociones**: Use cupones con límites de uso para no afectar el margen de ganancia de forma imprevista.
4. **Seguridad**: Nunca comparta su contraseña de Super Admin. Asigne roles de "Empleado" para el trabajo diario.

---
*Este manual es propiedad de la empresa y debe usarse como material de capacitación interna.*
