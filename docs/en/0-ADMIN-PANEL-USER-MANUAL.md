# Operations Manual: Administrative Panel

This manual is the definitive guide for the operational management of your business through the administrative panel. It is designed for administrators and employees, facilitating decision-making and total control of the platform.

---

## 4. Administrative Panel – Complete Guide

### 👤 Users
The user module allows managing who has access to the system and what actions they can perform.
- **How to create**: Go to "User Management," click "New User," fill in the name, email, password, and choose an assigned branch.
- **How to edit**: In the user table, use the pencil icon to modify data or change the role.
- **How to delete**: Use the trash icon. The system will ask for confirmation to prevent accidental deletions.
- **Permissions**:
  - **Super Admin**: Total control of configuration and finances.
  - **Admin**: Complete operational management (products, sales, stock).
  - **Employee**: Limited access to sales and basic queries.
  - **Client**: Profiles of end buyers (read-only from admin).

### 📦 Products
The heart of your commercial catalog.
- **Creation**: In "Products," use "New Product." Define name, brand, and description.
- **Images**: You can upload multiple photos per product. It is recommended to use clear backgrounds for better visualization.
- **Price and Stock**: Set the base price and the quantity available per branch.
- **Deactivate**: If a product should not be shown temporarily, uncheck the "Active" box instead of deleting it to preserve its history.

### 🏷️ Categories
- **Organization**: Structure your products by families (e.g., Grocery, Drinks, Cleaning). This greatly facilitates the customer's search on the web.

### 🤝 Suppliers and Purchases
Manage the replenishment of your merchandise.
- **Registration**: Save contact details, Tax ID, and address of your suppliers.
- **Purchase Order**: Document what you are requesting. An order goes through states: *Draft* -> *Confirmed* -> *Received*.
- **Payments**: Record when and how much you paid your suppliers to keep a healthy financial control.

### 💰 Sales
- **Registration**: The system automatically records sales from the web. For in-person sales, use the "New Sale" button that opens the point of sale terminal.
- **Cancellation**: If a sale was an error, you can cancel it from the details so that the stock is automatically replenished.
- **Automatic Cleanup (Cron)**: To protect your inventory, the system reserves products for 30 minutes when a customer starts a payment on the web. If the payment is not completed within that time, the system automatically cancels the order and releases the stock. These actions will appear in the "Audit History" under the user **SYSTEM**.

### 🎟️ Discounts and Coupons
Optimize your sales with promotions.
- **How to create**: Define a code (e.g., WELCOME), choose if it's a fixed amount discount or a percentage.
- **Validity**: Set start and end dates so the promotion deactivates on its own.

### 🚚 Shipping and Configuration
- **Methods**: Configure if you accept store pickup or home delivery.
- **Taxes and Currency**: Define the applicable VAT and the currency symbol of your region.
- **Maintenance**: Use the global switch to close the store during general inventories or important updates.

### 🚨 System Alerts
Technical monitoring and platform health status.
- **Viewing**: Go to "System" -> "Alerts". Here you will see all technical errors detected by the server.
- **Advanced Filters**: You can filter by **Severity** (Critical, High, Medium, Low), **Date Range**, and **Status** (Open/Resolved).
- **Details**: Click on "Details" to see the full technical message and the stack trace that helps developers diagnose issues.
- **Resolution**: Once a technical issue is resolved, mark it as "Resolved" to clear the list of pending items.

---

## 5. Full Operational Flow

### 🔄 Sales Flow (General Perspective)
```mermaid
graph TD
    A["Customer selects product"] --> B["Adds to cart"]
    B --> C{"Has coupon?"}
    C -- Yes --> D["Applies discount"]
    C -- No --> E["Selects shipping/pickup"]
    D --> E
    E --> F["Makes secure payment"]
    F --> G["System automatically discounts stock"]
    G --> H["Receipt and order notice are generated"]
```

### 📦 Supplier Purchase Flow
1. **Create Order**: Desired products and quantities are selected.
2. **Confirm**: The request is sent to the supplier.
3. **Reception**: Upon arrival of the merchandise, it is marked as "Received."
4. **Stock Update**: The system automatically adds the quantities to the inventory of the chosen branch.

---

## 6. Error Handling

| Problem | Possible Cause | Suggested Solution |
| :--- | :--- | :--- |
| **Failed payment** | Card rejected or connection error. | Ask the customer to retry or use another method. The order will remain as "Pending." |
| **Stock not discounted** | Sync error. | Check in "Stock Control" if the product has stock assigned to that branch. |
| **Maintenance Mode active** | Forgotten deactivation. | Go to Settings -> Features and turn off maintenance mode. |

---

## 7. Best Practices

1. **Organization**: Keep clear categories. An organized catalog sells 30% more.
2. **Stock**: Perform periodic audits using the "Stock Control" table to ensure that physical stock matches digital records.
3. **Promotions**: Use coupons with usage limits to not affect the profit margin unexpectedly.
4. **Security**: Never share your Super Admin password. Assign "Employee" roles for daily work.

---
*This manual is the property of the company and should be used as internal training material.*
