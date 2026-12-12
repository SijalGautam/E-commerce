# Seller shop: frontend to database

This guide follows the seller product-management flow through `src/SellerShop.jsx` and `src/backend/routes/sellerShop.js`: how form state becomes an HTTP request, how the API checks it, and how PostgreSQL stores the result.

## Flow at a glance

```mermaid
flowchart LR
  seller[Seller] --> ui[SellerShop.jsx]
  ui -->|authFetch with bearer token| route[/api/seller-shop]
  route --> auth[authenticate and authorize seller]
  auth -->|GET| read[Load products and categories]
  read --> db[(PostgreSQL)]
  auth -->|POST or PUT with FormData| upload[Multer stores image files]
  upload --> validate[Validate product, specs, and image order]
  validate --> tx[Run database transaction]
  tx --> db
  auth -->|DELETE| delete[Check ownership and order history]
  delete --> db
  db -->|JSON response| ui
  ui -->|GET /uploads/products/file.jpg| static[Express static file route]
  static -->|image bytes| ui
```

The API is mounted by `src/backend/server.js`. `router.use(authenticate, authorize("seller"))` in `sellerShop.js` protects every seller-shop route. A request must include a valid JWT for a seller before it reaches a route handler.

## Frontend: `SellerShop.jsx`

`SellerShop` owns the screen state. The form values, selected images, selected primary image, and product specifications stay in React state until the seller saves or deletes a product.

| Function or state | Role in the flow |
| --- | --- |
| `priceText` | Formats a product price for display. It does not affect the value stored in the database. |
| `refresh` | Fetches the signed-in seller's products and the category list using `authFetch`, then replaces `products` and `categories`. It runs when the page loads and after a successful create, update, or delete. |
| `useEffect` | Waits for session restoration. It sends non-sellers to `/login`; for a seller, it calls `refresh`. |
| `shown` (`useMemo`) | Applies the current stock/discount filter and sort order to the already-loaded products. This is client-side display logic; it does not issue a database query. |
| `openEdit(productId)` | Reads the product and its specs from the public `/product/:id` and `/product/:id/specs` endpoints. It checks that the returned `seller_id` matches the signed-in seller, then fills the form and image/spec state. The write routes still check ownership on the server. |
| `addProduct(event)` | Handles both create and update. It converts form state into `FormData`, sends it to `POST /api/seller-shop/products` or `PUT /api/seller-shop/products/:id`, handles the response, closes/resets the form, and reloads the list. |
| `deleteProduct()` | Asks for confirmation, sends `DELETE /api/seller-shop/products/:id`, reports any API error, and reloads the list after success. |

### `refresh`: load the seller's shop data

`refresh` takes no explicit arguments. It uses the `authFetch` function captured from `useAuth()` and the module-level `API` constant, `http://localhost:5000/api/seller-shop`. `useCallback` keeps the same function instance while `authFetch` stays the same, which lets the page's `useEffect` depend on it safely.

The function starts two requests at once with `Promise.all`:

1. `GET /api/seller-shop/` asks for the signed-in seller's product list.
2. `GET /api/seller-shop/categories` asks for categories used by the product form.

`authFetch` adds the bearer token. In `src/backend/server.js`, the first URL is routed to `sellerShop.js`; the categories URL reaches the same router's `/categories` handler. The router-wide `authenticate` middleware verifies the token and sets `req.user`. `authorize("seller")` rejects users whose role is not seller.

The product handler runs a parameterized PostgreSQL query using `req.user.id`. It returns each product's ID, name, price, discount, stock, creation time, primary image URL, and `total_sold` (the sum of matching `order_items.quantity`, or zero). The categories handler selects category IDs and names ordered alphabetically. Neither handler changes the database.

Once both responses arrive, `refresh` parses both response bodies as JSON. If either response is not successful, it throws `Could not load shop`; otherwise it calls `setProducts(productData)` and `setCategories(categoryData)`. Those state updates cause React to render again. `refresh` itself has no meaningful return value: its results are delivered through component state. On the initial page load, `useEffect` catches a rejected refresh and puts the error message in `error`. After a successful save or delete, the caller awaits `refresh` so the visible list matches the database.

Related files: `src/AuthContext.jsx` defines `authFetch`; `src/backend/server.js` mounts the routes; `src/backend/middleware/auth.js` verifies the JWT and seller role; `src/backend/routes/sellerShop.js` implements both GET handlers; and `src/backend/db.js` creates the PostgreSQL connection pool used by those handlers.

### `shown`: filter and sort the loaded products

`shown` is a `useMemo` value, not a request or a function that writes to the database. It takes its inputs from the component's current `products`, `filter`, and `sort` state. React recalculates it when any of those three values changes; changes to unrelated state, such as whether the edit dialog is open, do not require repeating this work.

First, it filters the `products` array:

- `filter === "all"` keeps every product.
- `filter === "discounted"` keeps products whose `discount_percent`, converted to a number, is greater than zero.
- The remaining option, `"in_stock"`, keeps products whose numeric `stock_quantity` is greater than zero.

Then it sorts that filtered array. `"price_low"` and `"price_high"` compare each item's discounted price, calculated as `price * (1 - discount_percent / 100)`. For `"newest"`, it compares `created_at` dates with newer dates first. The backend query already returns newest first, and this branch preserves that intended ordering using the timestamp values in each product row.

The result is the array used by the product-card render (`shown.map(...)`). The seller's filter and sort dropdowns update `filter` and `sort`; choosing one causes `shown` to be recalculated and React redraws the cards. `shown` does not call `refresh`, so changing a dropdown does not make another backend request. `refresh` supplies the source `products` array after the initial load or after a successful create, update, or delete.

### What `addProduct` sends

The text fields are appended to `FormData`. The specifications are serialized as JSON in `specs`. New image files are appended as repeated `images` fields. `image_order` records how to rebuild the image list: new files refer to their index in the uploaded file array, while images already on the product refer to their existing URL. `primary_image_index` tells the API which image should be marked primary.

`authFetch` from `AuthContext.jsx` adds the JWT in the `Authorization` header. For `FormData`, it leaves `Content-Type` to the browser so the multipart boundary is set correctly; this lets Multer read the fields and files.

### `addProduct(event)` in detail

The function's explicit input is the submit event from the product `<form>` (`onSubmit={addProduct}`). It has no direct return value for the UI; because it is `async`, calling it produces a Promise that resolves after the request, state updates, and refresh have finished. Its other inputs are values captured from `SellerShop` state: `form`, `specs`, `images`, `primaryImage`, `editingId`, plus the `authFetch` and `refresh` functions and the `API` constant.

The function proceeds in this order:

1. `event.preventDefault()` stops the browser's normal page submission and reload. It sets `busy` to disable save/delete actions and clears any previous error.
2. `new FormData()` creates a multipart request body. `Object.entries(form)` turns each field name/value into a form field. `JSON.stringify(specs)` makes the specification rows a string field that the backend can parse.
3. `images.filter(image => image.file)` creates the list of newly selected browser `File` objects. `forEach` appends each one under the repeated field name `images`, which matches the backend's `upload.array("images", 8)` configuration.
4. `images.map(...)` builds `image_order` in the same order the seller sees in the form. A new file is represented by its index in the filtered `files` array. A retained image is represented by its existing URL. `files.indexOf(image)` finds the new file's corresponding multipart index. The function also appends `primary_image_index`, converted to a string because `FormData` fields are strings.
5. The URL and method depend on `editingId`. With no ID, the function sends `POST` to `/api/seller-shop/products`; with an ID, it sends `PUT` to `/api/seller-shop/products/:id`. Both requests use `authFetch`, which adds the bearer token and lets the browser set the multipart `Content-Type` boundary.
6. `response.json()` reads the backend's JSON result. `response.ok` distinguishes a successful HTTP status from an error status. If the request failed, the function throws the server's `message` (or a fallback); the `catch` stores it in `error` so the page can show it.
7. On success, the dialog closes, edit mode and form/image/spec state reset, and `await refresh()` reloads the seller's products and categories. The `finally` block clears `busy` whether the request succeeded or failed.

On the backend, Multer parses the multipart request and writes new image files to disk. The POST or PUT handler parses `specs`, calls `readImageOrder` to validate image indexes and the primary-image index, and calls `isValidSpecRows` with the other field checks. It then uses a PostgreSQL transaction to write the product, its `product_images` rows, and its valid `product_specs` rows. For an update, existing image URLs must belong to that product and the SQL update is scoped by both product ID and `req.user.id`. A failed validation or database write returns an error response; failed writes roll back and remove newly uploaded files. A successful response is followed by the frontend `refresh` described above.

## Backend: `sellerShop.js`

The route file connects the HTTP request to PostgreSQL through the shared `pool` from `src/backend/db.js`.

| Function or route | Role in the flow |
| --- | --- |
| `removeUploadedFiles(files)` | Removes newly written disk files when validation or a database write fails, avoiding files that have no database record. |
| `readImageOrder(...)` | Parses and validates `image_order` and `primary_image_index`. It rejects invalid indexes, duplicate or missing file references, too many images, and existing-image entries during creation. Updates may include existing images. |
| `isValidSpecRows(rows)` | Checks that specs are an array of at most 100 objects with string names and values and an optional string group. |
| `upload` (Multer configuration) | Accepts at most eight JPG, PNG, or WEBP images, up to 5 MB each, and saves them under `src/backend/uploads/products`. |
| `GET /api/seller-shop/` | Selects only the current seller's products, their primary image, and sold quantity. It returns rows as JSON for `refresh`. |
| `GET /api/seller-shop/categories` | Returns categories for the form's category selector. |
| `POST /api/seller-shop/products` | Creates a product. Multer first saves uploaded image files under `src/backend/uploads/products`. The handler validates fields, specs, and image order; starts a transaction; inserts the product, image rows, and valid spec rows; then commits. The seller ID comes from the authenticated JWT, not the form. |
| `PUT /api/seller-shop/products/:id` | Updates a product only when both its ID and `seller_id` match the authenticated seller. It checks that retained image URLs belong to that product, replaces its image and spec rows, and commits all changes together. |
| `DELETE /api/seller-shop/products/:id` | Locks the seller-owned product row, refuses deletion if an order references it, removes any cart rows for it, and deletes the product in a transaction. Product images and specs are removed by their foreign-key cascade rules. |

The create and update handlers use parameterized SQL values. If a write fails, they roll back the transaction and remove newly uploaded files. A successful write returns JSON; the frontend then calls `refresh` to show the database's current state.

## Where product images are served

The database stores a relative path such as `/uploads/products/4-...jpg`, not the file bytes. `server.js` exposes the backend uploads directory at `/uploads`. The frontend's `getImageUrl` helper in `src/imageUrl.js` adds the backend origin (default `http://localhost:5000`) when rendering those paths. It also normalizes paths written by an earlier version that saved `/src/backend/uploads/...`.

## Delete behavior and order history

`order_items.product_id` does not cascade on product deletion. The seller API therefore returns HTTP `409` with a message when a product is part of an order, preserving the order's product reference. A product that is only in a customer's cart can be deleted; its cart rows are removed in the same transaction. The delete button appears only while editing a product, beside the update action.
