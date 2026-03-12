# Flujos y Diagramas de Secuencia

Esta sección detalla los flujos críticos del negocio mediante diagramas de secuencia.

---

## 1. Flujo Completo de Venta (Checkout)

Proceso desde que el usuario confirma el carrito hasta la creación de la orden.

```mermaid
sequenceDiagram
    participant User as Usuario
    participant API as API Backend
    participant DB as Base de Datos
    participant MP as Mercado Pago

    User->>API: POST /sales/checkout (items, pago)
    
    activate API
    API->>API: Validar Token (Auth)
    
    API->>DB: Iniciar Transacción
    
    rect rgb(240, 248, 255)
        Note over API,DB: Verificación de Stock (Bloqueo Pesimista)
        loop Para cada item
            API->>DB: SELECT * FROM BranchInventory FOR UPDATE
            alt Stock Insuficiente
                DB-->>API: Error
                API-->>User: 409 Conflict (Stock insuficiente)
            end
        end
    end
    
    API->>API: Calcular Totales (Descuentos, Impuestos)
    
    API->>DB: Crear Sale (Estado: PENDIENTE)
    API->>DB: Crear SaleItems
    API->>DB: Decrementar Stock
    API->>DB: Crear StockMovements (Log)
    
    API->>DB: Commit Transacción
    
    alt Pago Online (Mercado Pago)
        API->>MP: Crear Preferencia de Pago
        MP-->>API: Link de Pago
        API-->>User: { saleId, paymentLink }
    else Pago Efectivo / POS
        API->>DB: Actualizar Sale (Estado: COMPLETADA)
        API-->>User: { saleId, status: COMPLETADA }
    end
    
    deactivate API
```

---

## 2. Flujo de Transferencia de Stock

Movimiento de mercadería entre sucursales.

```mermaid
sequenceDiagram
    participant Admin as Administrador
    participant API as API Backend
    participant DB as Base de Datos

    Note over Admin: Paso 1: Crear Transferencia
    Admin->>API: POST /stock-transfers (origen, destino, items)
    API->>DB: Transacción:
    API->>DB: 1. Verificar stock en Origen
    API->>DB: 2. Decrementar stock Origen
    API->>DB: 3. Crear StockMovement (TRANSFER_OUT)
    API->>DB: 4. Crear StockTransfer (Estado: PENDIENTE)
    API-->>Admin: Transferencia Creada
    
    Note over Admin: Paso 2: Recepción en Destino
    Admin->>API: PUT /stock-transfers/:id/receive
    API->>DB: Transacción:
    API->>DB: 1. Verificar estado PENDIENTE
    API->>DB: 2. Incrementar stock Destino
    API->>DB: 3. Crear StockMovement (TRANSFER_IN)
    API->>DB: 4. Actualizar StockTransfer (Estado: COMPLETADA)
    API-->>Admin: Transferencia Completada
```

---

## 3. Cálculo de Descuentos

Lógica del motor de promociones.

```mermaid
flowchart TD
    Start[Inicio Cálculo] --> FetchRules[Obtener Reglas Activas]
    FetchRules --> SortRules[Ordenar por Prioridad]
    SortRules --> Loop[Iterar Reglas]
    
    Loop --> CheckScope{Aplica a?}
    CheckScope -->|Producto| MatchProd[Verificar ID Producto]
    CheckScope -->|Categoría| MatchCat[Verificar ID Categoría]
    CheckScope -->|Global| MatchGlobal[Verificar Total Carrito]
    
    MatchProd --> CheckCond[Verificar Condiciones<br/>(Min Cantidad/Monto)]
    MatchCat --> CheckCond
    MatchGlobal --> CheckCond
    
    CheckCond -->|Cumple| CalcAmt[Calcular Monto Descuento]
    CheckCond -->|No Cumple| NextRule[Siguiente Regla]
    
    CalcAmt --> StackCheck{Es Apilable?}
    StackCheck -->|Si| AddTotal[Sumar al Total Descuento]
    StackCheck -->|No| CheckApplied{Ya hay No-Apilable?}
    
    CheckApplied -->|Si| Skip[Ignorar Regla]
    CheckApplied -->|No| ApplyUnique[Aplicar y Bloquear Resto]
    
    ApplyUnique --> Stop[Fin Cálculo]
    AddTotal --> NextRule
    
    NextRule --> Loop
    Loop -->|Fin Lista| Stop
```

---

## 4. Gestión de Órdenes de Compra (Proveedores)

Ciclo de vida de una reposición de stock.

```mermaid
stateDiagram-v2
    [*] --> Borrador: Crear Orden
    Borrador --> Pendiente: Confirmar Pedido
    Pendiente --> EnCamino: Proveedor Despacha
    Pendiente --> Cancelada: Cancelar
    EnCamino --> Recibida: Mercadería Llega
    Recibida --> [*]: Stock Actualizado
```

**Estados**:
1. **BORRADOR**: Admin está armando el pedido. No afecta nada.
2. **PENDIENTE**: Pedido enviado al proveedor. Se espera confirmación.
3. **EN_CAMINO**: Proveedor confirma envío.
4. **RECIBIDA**: Mercadería ingresa al depósito. **Aquí se incrementa el stock**.
5. **CANCELADA**: Pedido anulado.

---

## 5. Recuperación de Contraseña

Flujo seguro de reset de password.

1. **Solicitud**: Usuario ingresa email en `/auth/forgot-password`.
2. **Generación**: Backend genera token criptográfico aleatorio (con salt) y lo guarda en DB con expiración (1 hora).
3. **Envío**: Se envía email con link `https://tutienda.com/reset-password?token=XYZ`.
4. **Validación**: Usuario accede al link, frontend valida formato.
5. **Cambio**: Usuario envía nueva password + token a `/auth/reset-password`.
6. **Confirmación**: Backend verifica token, fecha y actualiza hash de password. Token se marca como usado.

---

**Siguiente**: [Despliegue y Configuración](./09-despliegue.md)
