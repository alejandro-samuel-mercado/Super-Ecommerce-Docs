# Flows and Sequence Diagrams

Visual guides for major system operations.

---

## 1. Complete Sale Flow (Customer → Backend)

```mermaid
sequenceDiagram
    participant Customer
    participant Frontend
    participant API
    participant SaleService
    participant DiscountService
    participant DB
    
    Customer->>Frontend: Add items to cart
    Frontend->>Frontend: Store cart (localStorage or DB)
    Customer->>Frontend: Click "Checkout"
    Frontend->>API: POST /sales/checkout (items, payment, delivery)
    
    API->>SaleService: createSale(userId, saleData)
    
    SaleService->>DB: BEGIN TRANSACTION
    
    Note over SaleService,DB: 1. Validate stock (with row locks)
    SaleService->>DB: SELECT ... FROM BranchInventory FOR UPDATE
    DB-->>SaleService: inventory records
    alt Stock Available
        Note over SaleService: 2. Calculate pricing
        SaleService->>DiscountService: calculateDiscounts(cartItems)
        DiscountService-->>SaleService: { totalDiscount, appliedDiscounts }
        
        Note over SaleService: 3. Validate coupon (if provided)
        SaleService->>DB: Find coupon { code, active, notExpired }
        DB-->>SaleService: coupon
        SaleService->>SaleService: Calculate coupon discount
        
        Note over SaleService: 4. Calculate final total
        SaleService->>SaleService: total = subtotal - discounts + shipping + tax
        
        Note over SaleService,DB: 5. Create sale record
        SaleService->>DB: INSERT INTO Sale {...}
        DB-->>SaleService: sale.id
        
        Note over SaleService,DB: 6. Create sale items & update stock
        loop For each item
            SaleService->>DB: INSERT INTO SaleItem {...}
            SaleService->>DB: UPDATE BranchInventory SET stock = stock - qty
            SaleService->>DB: INSERT INTO StockMovement (type: SALE)
        end
        
        Note over SaleService: 7. Deduct points & update coupon
        SaleService->>DB: UPDATE User SET points = points - pointsUsed
        SaleService->>DB: UPDATE Coupon SET usedCount = usedCount + 1
        
        SaleService->>DB: COMMIT TRANSACTION
        
        alt Payment = MERCADO_PAGO
            SaleService->>SaleService: generatePaymentLink()
            SaleService-->>API: { sale, paymentLink }
            API-->>Frontend: 201 { success: true, data: { sale, paymentLink } }
            Frontend->>Customer: Redirect to Mercado Pago
        else Payment = EFECTIVO/TARJETA
            SaleService-->>API: { sale }
            API-->>Frontend: 201 { success: true, data: { sale } }
            Frontend->>Customer: Show order confirmation
        end
    else Stock Insufficient
        SaleService->>DB: ROLLBACK TRANSACTION
        SaleService-->>API: Error: "Stock insuficiente para SKU X"
        API-->>Frontend: 400 { success: false, message: "..." }
        Frontend->>Customer: Show error message
    end
```

---

## 2. Stock Transfer Flow (Multi-Branch)

```mermaid
sequenceDiagram
    participant Admin
    participant Frontend
    participant API
    participant TransferService
    participant DB
    participant Socket
    
    Admin->>Frontend: Create new transfer
    Frontend->>Frontend: Select origin & destination branches
    Frontend->>Frontend: Add items (SKU + quantity)
    Frontend->>API: POST /stock-transfers { originId, destinationId, items }
    
    API->>TransferService: createTransfer(data)
    TransferService->>DB: BEGIN TRANSACTION
    
    Note over TransferService,DB: 1. Validate stock at origin
    TransferService->>DB: SELECT stock FROM BranchInventory WHERE sucursalId = origin
    alt Stock Available
        Note over TransferService,DB: 2. Create transfer record
        TransferService->>DB: INSERT INTO StockTransfer (status: PENDIENTE)
        DB-->>TransferService: transfer.id
        
        Note over TransferService,DB: 3. Decrement origin stock immediately
        loop For each item
            TransferService->>DB: UPDATE BranchInventory (origin) SET stock = stock - qty
            TransferService->>DB: INSERT INTO StockMovement (type: TRANSFER_OUT, reason: "TRANSFER-{id}")
            TransferService->>DB: INSERT INTO StockTransferItem
        end
        
        TransferService->>DB: COMMIT TRANSACTION
        TransferService-->>API: { transfer }
        API-->>Frontend: 201 { success: true, data: { transfer } }
        
        Note over Socket: Real-time notification
        API->>Socket: emit('stock-update', { sucursalId: origin })
        
        Frontend->>Admin: Show transfer created (status: PENDIENTE)
        
        Note over Admin: --- Later: Destination receives ---
        Admin->>Frontend: Mark transfer as received
        Frontend->>API: PUT /stock-transfers/{id}/receive
        
        API->>TransferService: receiveTransfer(id)
        TransferService->>DB: BEGIN TRANSACTION
        
        Note over TransferService,DB: 4. Increment destination stock
        loop For each item
            TransferService->>DB: UPDATE BranchInventory (destination) SET stock = stock + qty
            TransferService->>DB: INSERT INTO StockMovement (type: TRANSFER_IN)
        end
        
        TransferService->>DB: UPDATE StockTransfer SET status = COMPLETADA
        TransferService->>DB: COMMIT TRANSACTION
        
        API->>Socket: emit('stock-update', { sucursalId: destination })
        
        TransferService-->>API: { transfer }
        API-->>Frontend: 200 { success: true }
        Frontend->>Admin: Show transfer completed
    else Insufficient Stock
        TransferService->>DB: ROLLBACK TRANSACTION
        TransferService-->>API: Error
        API-->>Frontend: 400 { success: false, message: "Stock insuficiente" }
    end
```

---

## 3. Discount Calculation Flow

```mermaid
flowchart TD
    Start[Cart Items] --> FetchDiscounts[Fetch Active Discounts from DB]
    FetchDiscounts --> ProductDiscounts{Any Product-Specific Discounts?}
    
    ProductDiscounts -->|Yes| ApplyProduct[Apply Product Discounts<br/>Priority: 1]
    ProductDiscounts -->|No| CategoryDiscounts
    
    ApplyProduct --> MarkProduct[Mark SKUs as discounted]
    MarkProduct --> CategoryDiscounts
    
    CategoryDiscounts{Any Category Discounts?}
    CategoryDiscounts -->|Yes| ApplyCategory[Apply Category Discounts<br/>Only to un-discounted items<br/>Priority: 2]
    CategoryDiscounts -->|No| GlobalDiscounts
    
    ApplyCategory --> MarkCategory[Mark SKUs as discounted]
    MarkCategory --> GlobalDiscounts
    
    GlobalDiscounts{Any Global Discounts?}
    GlobalDiscounts -->|Yes| ApplyGlobal[Apply Global Discounts<br/>Only to un-discounted items<br/>Priority: 3]
    GlobalDiscounts -->|No| PaymentDiscounts
    
    ApplyGlobal --> MarkGlobal[Mark SKUs as discounted]
    MarkGlobal --> PaymentDiscounts
    
    PaymentDiscounts{Payment Method Discount?}
    PaymentDiscounts -->|Yes| CheckPayment{Payment Type Matches?}
    PaymentDiscounts -->|No| Calculate
    
    CheckPayment -->|Yes| ApplyPayment[Apply Payment Discount<br/>To all items]
    CheckPayment -->|No| Calculate
    
    ApplyPayment --> Calculate[Calculate Total Discount]
    Calculate --> Return[Return:<br/>totalDiscountAmount<br/>appliedDiscounts array]
```

**Discount Priority**:
1. PRODUCT-specific (highest)
2. CATEGORY-wide
3. GLOBAL
4. PAYMENT_METHOD (applies to all)

**Example**:
```javascript
const appliedDiscounts = [
  { id: 5, name: "20% off Nike products", type: "PRODUCT", amount: 30.00 },
  { id: 12, name: "10% off for EFECTIVO", type: "PAYMENT_METHOD", amount: 15.00 }
];
const totalDiscountAmount = 45.00;
```

---

## 4. Purchase Order Flow

```mermaid
sequenceDiagram
    participant Admin
    participant Frontend
    participant API
    participant PurchaseService
    participant DB
    
    Admin->>Frontend: Create purchase order
    Frontend->>Frontend: Select supplier
    Frontend->>Frontend: Add items (SKU + quantity + cost)
    Frontend->>API: POST /purchases { supplierId, sucursalId, items }
    
    API->>PurchaseService: createPurchase(data)
    PurchaseService->>DB: BEGIN TRANSACTION
    
    PurchaseService->>DB: INSERT INTO Purchase (status: PENDIENTE)
    DB-->>PurchaseService: purchase.id
    
    loop For each item
        PurchaseService->>DB: INSERT INTO PurchaseItem { purchaseId, skuId, quantity, costPrice }
    end
    
    PurchaseService->>DB: UPDATE Purchase SET totalCost = SUM(quantity * costPrice)
    PurchaseService->>DB: COMMIT TRANSACTION
    
    PurchaseService-->>API: { purchase }
    API-->>Frontend: 201 { success: true, data: { purchase } }
    Frontend->>Admin: Show PO created (status: PENDIENTE)
    
    Note over Admin: --- Later: Goods received ---
    Admin->>Frontend: Mark PO as received
    Frontend->>API: PUT /purchases/{id}/receive
    
    API->>PurchaseService: receivePurchase(id)
    PurchaseService->>DB: BEGIN TRANSACTION
    
    Note over PurchaseService,DB: Increment stock for all items
    loop For each purchase item
        PurchaseService->>DB: UPDATE BranchInventory SET stock = stock + qty
        PurchaseService->>DB: INSERT INTO StockMovement (type: PURCHASE, reason: "PURCHASE-{id}")
    end
  
    PurchaseService->>DB: UPDATE Purchase SET status = RECIBIDA, receivedAt = NOW()
    PurchaseService->>DB: COMMIT TRANSACTION
    
    PurchaseService-->>API: { purchase }
    API-->>Frontend: 200 { success: true }
    Frontend->>Admin: Show PO received
```

---

## 5. Password Reset Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant AuthService
    participant DB
    participant Email
    
    User->>Frontend: Click "Forgot Password"
    Frontend->>Frontend: Enter email
    Frontend->>API: POST /auth/password-reset-request { email }
    
    API->>AuthService: requestPasswordReset(email)
    AuthService->>DB: Find user { email }
    
    alt User Exists
        AuthService->>AuthService: generateResetToken() [UUID]
        AuthService->>DB: Store resetToken { token, userId, expiresAt: +1hour }
        AuthService->>Email: Send reset email with link
        Email-->>User: Email: "Reset your password: https://...?token={token}"
        AuthService-->>API: { success: true }
        API-->>Frontend: 200 { success: true, message: "Email sent" }
    else User Not Found
        Note over AuthService: Security: Don't reveal user doesn't exist
        AuthService-->>API: { success: true }
        API-->>Frontend: 200 { success: true, message: "Email sent" }
    end
    
    User->>User: Click link in email
    User->>Frontend: Opens /reset-password?token={token}
    Frontend->>Frontend: Enter new password
    Frontend->>API: POST /auth/password-reset { token, newPassword }
    
    API->>AuthService: resetPassword(token, newPassword)
    AuthService->>DB: Find resetToken { token, notExpired }
    
    alt Valid Token
        AuthService->>AuthService: hashPassword(newPassword)
        AuthService->>DB: UPDATE User SET password = hashedPassword
        AuthService->>DB: DELETE resetToken (one-time use)
        AuthService-->>API: { success: true }
        API-->>Frontend: 200 { success: true, message: "Password updated" }
        Frontend->>User: Redirect to login
    else Invalid/Expired Token
        AuthService-->>API: Error
        API-->>Frontend: 400 { success: false, message: "Invalid or expired token" }
        Frontend->>User: Show error
    end
```

---

## 6. Real-Time Stock Update Flow

```mermaid
sequenceDiagram
    participant AdminA as Admin (Branch 1)
    participant AdminB as Admin (Branch 2)
    participant Frontend
    participant API
    participant StockService
    participant DB
    participant Socket
    
    AdminA->>Frontend: Adjust stock for SKU 10 at Branch 1
    Frontend->>API: POST /admin-stock/adjust { skuId: 10, sucursalId: 1, quantity: +50 }
    
    API->>StockService: adjustStock(data)
    StockService->>DB: BEGIN TRANSACTION
    
    StockService->>DB: UPDATE BranchInventory SET stock = stock + 50
    StockService->>DB: INSERT INTO StockMovement (type: ADJUSTMENT, reason: "Manual adjustment")
    
    StockService->>DB: COMMIT TRANSACTION
    
    StockService-->>API: { updatedInventory }
    
    Note over API,Socket: Broadcast real-time update
    API->>Socket: io.to('branch-1').emit('stock-update', { skuId: 10, newStock: 150 })
    
    Socket-->>Frontend: Real-time event received
    Frontend->>Frontend: queryClient.invalidateQueries(['products'])
    Frontend->>Frontend: Refetch product list
    
    alt AdminB is viewing Branch 1
        Socket-->>AdminB: Receives stock-update event
        AdminB->>AdminB: UI updates automatically
        AdminB->>AdminB: Shows toast: "Stock updated for SKU 10"
    end
    
    API-->>Frontend: 200 { success: true, data: { updatedInventory } }
    Frontend->>AdminA: Show success message
```

---

## 7. Coupon Validation Flow

```mermaid
flowchart TD
    Start[User enters coupon code] --> Fetch[Fetch coupon from DB]
    Fetch --> Exists{Coupon exists?}
    
    Exists -->|No| InvalidCoupon[Return: Invalid coupon code]
    Exists -->|Yes| Active{Active = true?}
    
    Active -->|No| Inactive[Return: Coupon inactive]
    Active -->|Yes| Expired{Current date > expiresAt?}
    
    Expired -->|Yes| ExpiredCoupon[Return: Coupon expired]
    Expired -->|No| MinPurchase{Subtotal >= minPurchase?}
    
    MinPurchase -->|No| BelowMin[Return: Minimum purchase not met]
    MinPurchase -->|Yes| MaxUses{usedCount < maxUses?}
    
    MaxUses -->|No| MaxReached[Return: Coupon usage limit reached]
    MaxUses -->|Yes| UserLimit{User's usage < maxUsesPerCustomer?}
    
    UserLimit -->|No| UserMaxReached[Return: You've already used this coupon]
    UserLimit -->|Yes| Calculate[Calculate Discount]
    
    Calculate --> Type{Type?}
    Type -->|PERCENTAGE| CalcPercent[discount = subtotal * value / 100]
    Type -->|FIXED| CalcFixed[discount = value]
    
    CalcPercent --> Return[Return: VALID<br/>discount amount]
    CalcFixed --> Return
```

---

