# Store App

I built this project to gauge my skills in web development. As a result, the UI/UX is currently lax and needs improvement. I did not follow formal software design principles while building it, so the project structure reflects my own choices rather than a standard architecture.

Store App is a full-stack e-commerce application with customer and seller features. Customers can browse and search products, view product details and reviews, manage a cart, place orders, and update their profile. Sellers can manage products and their shop information. The app also includes authentication and order status tracking.

## Technology

### Frontend

- **React 19** builds the interface from reusable components and manages interactive page state.
- **React DOM** mounts the React application in the browser.
- **React Router 7** handles client-side pages, URL parameters, search parameters, and protected routes.
- **Vite 8** provides the frontend development server and production build tooling.
- **Tailwind CSS 4** provides utility classes for styling; its Vite plugin integrates it with the build.
- **JavaScript and CSS** are used for application logic and additional component styling.

### Backend

- **Node.js** runs the backend server.
- **Express 5** exposes the HTTP API and organizes endpoints for authentication, products, categories, search, profiles, carts, seller shops, and orders.
- **PostgreSQL** stores application data. The `pg` package provides the connection pool and database queries; the schema is documented in `src/backend/backend.sql`.
- **bcryptjs** hashes passwords, and **jsonwebtoken** creates and verifies JWT-based authentication tokens.
- **Multer** handles uploaded product images and profile avatars.
- **cors** enables cross-origin requests from the frontend during development, while **dotenv** loads backend configuration from environment variables.

## Main features

- Browse the storefront, categories, product listings, and product details.
- Search and filter the product catalogue.
- Register and log in as a customer or seller, with authenticated routes and role-aware API access.
- View and update a profile, including an avatar.
- Add products to a cart and check out.
- View orders and their status history.
- Manage seller shop details and product listings.
- View product ratings, reviews, and seller replies.

## Project layout

The repository currently keeps the frontend source and backend together:

```text
.
├── src/                  # React application, pages, components, and styles
│   └── backend/          # Express API, routes, database setup, and SQL schema
├── public/               # Static frontend assets
├── index.html            # Vite frontend entry document
├── package.json          # Frontend scripts and dependencies
└── vite.config.js        # Vite, React, and Tailwind CSS configuration
```

## Getting started

### Requirements

- Node.js and npm
- PostgreSQL

### Configure the database and backend

1. Create a PostgreSQL database and initialize its tables using `src/backend/backend.sql`.
2. Create `src/backend/.env` with the connection settings expected by `src/backend/db.js` and a JWT secret. Keep secrets out of version control.
3. Install backend dependencies and start the API:

   ```bash
   cd src/backend
   npm install
   npm run dev
   ```

   The API defaults to `http://localhost:5000`.

### Start the frontend

In a separate terminal, from the repository root:

```bash
npm install
npm run dev
```

Vite prints the local URL when the development server starts. The frontend currently makes API requests to `http://localhost:5000`.

### Available scripts

Run these from the repository root for the frontend:

```bash
npm run dev      # Start the Vite development server
npm run build    # Create a production build
npm run preview  # Preview the production build locally
npm run lint     # Run ESLint
```

Run these from `src/backend` for the backend:

```bash
npm start        # Start the Express API
npm run dev      # Start the API with nodemon
npm test         # Run the order route tests
```

## Roadmap

In upcoming patches, I plan to improve the UI/UX, organize the file structure, and add more security checks.
