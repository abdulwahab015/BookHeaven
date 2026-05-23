# Book Heaven

Online bookstore built for a database course project: SQL Server on the back end, Express API, React storefront. Browse books, cart, wallet checkout, reviews, wishlist, and an admin panel for stock.

## Stack

- **DB:** Microsoft SQL Server (`bookstore_db`)
- **API:** Node, Express, `mssql`, JWT, bcrypt
- **UI:** React 19, Vite, Tailwind, React Router

## Project layout

```
├── server.js          # REST API
├── package.json
├── client/            # Vite + React app
├── database/
│   ├── schema.sql     # full DB build + seed (drops DB first)
│   └── fix_demo_passwords.sql
└── .env               # create from .env.example (not committed)
```

## Setup

### 1. Database

Open `database/schema.sql` in SSMS or `sqlcmd` and run it. It **drops** `bookstore_db` if it exists, then recreates tables, views, and sample data.

Already have data but logins fail? Run `database/fix_demo_passwords.sql` instead of the full schema.

### 2. Environment

Copy `.env.example` to `.env` in the project root and set your SQL Server host and credentials:

```env
DB_SERVER=localhost
DB_NAME=bookstore_db
DB_USER=sa
DB_PASSWORD=...
```

### 3. API

```bash
npm install
npm run dev
```

API listens on **http://localhost:3000** (`npm start` runs without nodemon).

### 4. Client

```bash
cd client
npm install
npm run dev
```

App: **http://localhost:5173**

Optional: `client/.env` with `VITE_API_URL=http://localhost:3000/api` if the API is on another host.

## Demo logins

| Role  | Email                 | Password   |
|-------|------------------------|------------|
| Admin | admin@bookstore.com    | Admin123!  |
| User  | alice@example.com      | User123!   |
| User  | bob@example.com        | User123!   |
| User  | sara@example.com       | User123!   |

Discount codes in seed data: `SAVE10`, `BOOK20`.

## Book covers

Put images in `client/public/covers/` so paths match `cover_url` in the database (e.g. `/covers/1984.jpg`). Logo: `client/public/Book Heaven.png`.

## What it does

- Shop with search, genre, author, and price filters
- Cart, discount preview, wallet payment at checkout
- Reviews (one per user per book; posting again updates yours)
- Wishlist, order history, wallet top-up
- Admin: dashboard stats, restock, add/delete books

Checkout runs in one SQL transaction: stock check → order + line items → stock log → wallet debit → payment row → clear cart.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Network error on login | Start the API (`npm run dev` in project root). |
| DB connection failed | Check `DB_SERVER` / `DB_PORT`; enable TCP on SQL Server. |
| Wrong password after restore | Run `fix_demo_passwords.sql`. |
| Missing covers | File under `client/public/` must match `cover_url` in SQL. |

Both terminals need to stay running in development (API + Vite).
