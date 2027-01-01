# Order Management: Frontend to Database

This guide follows an order through the application: a customer chooses products, the browser calls the API, Express validates the request and writes one shared order record, and both customer and seller later read and update that record.

## Main pieces

| File | Responsibility |
| --- | --- |
| `src/productHero.jsx` | Adds a product to the cart for **Buy Now**, then opens the cart with that product selected for checkout. |
| `src/Cart.jsx` | Loads and edits cart lines, collects shipping details, submits checkout, and navigates to the customer’s To Ship list. |
| `src/AuthContext.jsx` | Supplies the signed-in user and `authFetch`, which attaches the bearer token to API requests. |
| `src/backend/middleware/auth.js` | Verifies the bearer token and attaches `{ id, role }` to `req.user`. |
| `src/backend/routes/orders.js` | Implements checkout, order queries, access checks, valid status transitions, payment confirmation, stock restoration, and history writes. |
| `src/OrdersPage.jsx` | Loads the unified order catalogue, filters and sorts it, and presents the same order records to either role. |
| `src/OrderDetailsModal.jsx` | Shows the selected order, shipping and payment details, status history, and the action buttons allowed for the current role and status. |
| `src/profile.jsx` and `src/backend/routes/profile.js` | Provide dashboard shortcuts and status-based counts. Shortcuts open the matching filter in `/orders`. |
| `src/backend/server.js` | Mounts the orders API and creates/backfills the status-history table when the backend starts. |
| `src/backend/backend.sql` | Documents the order-history table alongside the existing order and payment tables. |

## 1. Customer places an order

### Checkout

The customer can start checkout from the cart or click **Buy Now** on a product:

1. In `productHero.jsx`, `buyNow()` sends `POST /api/cart/items` through `authFetch`. The cart endpoint checks product stock and adds the requested quantity to the customer’s existing cart. It then navigates to `/cart?buyNow=<product id>`.
2. In `Cart.jsx`, `refresh()` loads the signed-in customer’s cart. When it sees the `buyNow` query parameter, it selects only that product and opens checkout. Normal cart checkout uses the customer’s checked items.
3. `submitCheckout()` sends `POST /api/orders/checkout` with the selected cart item IDs and shipping details. `authFetch` adds the bearer token; Express authentication turns it into `req.user`.
4. The checkout handler in `routes/orders.js` accepts customers only, validates the address and item IDs, and starts a PostgreSQL transaction. It locks the selected cart and product rows, checks ownership and stock again, then groups selected items by seller.
5. For each seller group, checkout inserts an `orders` row in `pending` status, its `order_items`, and a pending cash-on-delivery `payments` row. Splitting at checkout gives each seller an order they can manage without changing another seller’s order.
6. It reduces product stock, writes the initial `pending` event to `order_status_history`, removes the checked cart rows, and commits. If any step fails, the transaction rolls back so the customer does not get a partial checkout.
7. On success, `Cart.jsx` navigates to `/orders?status=to_ship`.

### What the database stores

- `orders` is the durable order record: customer, shipping address, date, totals, and current status.
- `order_items` stores the purchased product, quantity, price snapshot, discount, and line total.
- `payments` stores the payment method, pending/paid state, amount, and `paid_at` timestamp.
- `order_status_history` stores each old and new status, timestamp, actor role, actor ID, and actor name. Orders are never deleted during a status change.

## 2. Both roles load the same orders

`OrdersPage.jsx` reads the role from `AuthContext`, takes the initial filter from the URL, and calls `refresh()`. That function requests `GET /api/orders?status=…&sort=…&category=…` and stores the returned orders. It also loads category options from `GET /api/orders/categories`.

The API chooses its ownership scope from the verified `req.user`:

- Customers only receive orders whose `customer_id` matches their account.
- Sellers only receive orders containing products assigned to their `seller_id`.

The SQL query joins the order to customer/payment details and aggregates its products and status history. The response therefore gives the card and modal one consistent view of an order. Status filters are derived from `orders.status`; category filtering checks the order’s product lines. Sorting uses `order_date` newest-first by default, or oldest-first when selected.

The page refreshes after an action, when the browser tab regains focus, and every 15 seconds. This lets the customer and seller screens pick up changes made from the other account without maintaining separate frontend order lists.

## 3. Seller and customer change order status

Clicking an order card in `OrdersPage.jsx` selects its order ID. The page passes the matching order to `OrderDetailsModal.jsx`, which renders the products, totals, shipping destination, customer/store details, current status, and ordered history events.

The modal’s `update()` function sends `PATCH /api/orders/:id/status` with an action. It asks for confirmation before cancellation. The backend then:

1. Locks the order row in a transaction.
2. Checks that the customer owns the order or that the seller owns its products.
3. Calls `nextOrderStatus(role, action, currentStatus)`. This pure function is the central transition policy; invalid roles, repeated actions, and invalid status changes return no next status and receive a `409` response.
4. Writes the new `orders.status`. For **Payment Received**, it also marks `payments.payment_status` as `paid` and sets `paid_at`. For cancellation, it restores the purchased quantities to product stock.
5. Calls `writeHistory()` with the previous status, next status, and authenticated actor identity, then commits.

After a successful response, the modal callback closes the modal and refreshes the order list. The order remains available in All Orders, and its new filter membership is determined by its updated status.

### Lifecycle and filters

| Action | Previous status | New status | Customer section | Seller section |
| --- | --- | --- | --- | --- |
| Checkout | — | `pending` | To Ship | To Respond |
| Confirm order | `pending` | `confirmed` | To Ship | To Deliver |
| Product Shipping | `confirmed` | `shipping` | To Ship, with a Product Shipping indicator | Delivering |
| Delivered | `shipping` (or `confirmed`) | `shipped` | To Receive | Delivered |
| Received | `shipped` | `received` | To Pay | Yet to Pay |
| Payment Received | `received` | `paid` | Paid | Paid |
| Cancel order | `pending`, `confirmed`, or `shipping` | `cancelled` | Returns & Cancellations | Returns & Cancellations |

The customer’s **Received** action is separate from the seller’s **Delivered** action. Payment is not marked paid until the seller confirms it after receipt.

## 4. Dashboard shortcuts and counts

`ROLE_LINKS` in `profile.jsx` points each dashboard shortcut to a preset `/orders?status=…` URL. The same `OrdersPage` component handles every preset, so a shortcut does not create a separate order view.

`GET /api/profile/counts` in `routes/profile.js` counts orders by their stored status and, for sellers, scopes counts to orders containing their products. These counts decorate the dashboard shortcuts; the order list itself always comes from `GET /api/orders`.

## 5. Tests and current limits

`src/backend/routes/orders.test.js` uses Node’s built-in test runner to cover allowed lifecycle transitions, cancellation eligibility, role restrictions, and duplicate/invalid actions. Run it from `src/backend` with `npm test`.

The existing product/order schema has no product-variation table, so the modal displays **Variations: None** unless a future order item model adds variation data. Checkout currently uses cash on delivery; the seller’s payment confirmation is the point that records the payment as paid.
