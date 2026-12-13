# WedPlan — API Server

REST API for **WedPlan**, a role-based wedding planning platform.

Customers discover wedding vendors and request bookings. Vendors publish services and manage
booking requests. Admins moderate users, services and transactions.

This repository contains the **Express + MongoDB server**. The web app lives in a separate
Next.js repository.

- **Live API:** _add your deployed link here_
- **Client repository:** _add your GitHub link here_
- **Server repository:** _add your GitHub link here_

---

## Features

### Authentication & roles
- JWT verification with Better Auth public keys (JWKS) — the token is never trusted blindly
- `req.user` is rebuilt from the MongoDB user document on every request
- Role middleware: `admin`, `vendor`, `customer`
- `401` for missing/invalid token, `403` for a wrong role or a blocked user

### Services
- Public list shows only `approved` + available services
- Vendors create, edit, delete and show/hide their own services
- Free vendors can publish at most 3 services; premium vendors have no limit
- Admin can approve, reject and delete any service
- Multiple service images (`images[]`) with the first one used as the cover

### Bookings
- Customers send booking requests (event date, location, message)
- A booking starts as `pending`; vendors accept or reject it
- Customers can cancel only their own pending bookings
- Duplicate requests for the same service and date are rejected
- Optional Stripe payment for a booking, confirmed by webhook

### Premium & payments
- Stripe Checkout in test mode (vendor premium and customer premium plans)
- Premium is activated only after a verified payment (webhook or server-side session check)
- `checkout.session.completed`, `customer.subscription.deleted` and `invoice.payment_failed`
  are all handled
- Every successful payment is saved in the `transactions` collection
- Admin can never mark a failed payment as successful

### Admin
- Dashboard numbers: users, vendors, customers, services, pending services, transactions
- User list, block / unblock
- All bookings and all transactions

---

## Tech stack

| Part | Technology |
| ---- | ---------- |
| Runtime | Node.js |
| Framework | Express 5 |
| Database | MongoDB (`mongodb` driver) |
| Auth | JWT (jose) verified against Better Auth JWKS |
| Payments | Stripe Checkout + webhooks |
| Language | JavaScript (ES modules) |

---

## Project structure

```
index.js                    # Express app, middleware order, routes
src/
├── config/
│   ├── db.js               # MongoDB connection and collections
│   └── stripe.js           # Stripe client (secret key stays on the server)
├── middleware/
│   └── auth.js             # isAuthenticated + allowRoles
└── routes/
    ├── services.js         # public list, vendor CRUD, admin approve/reject
    ├── bookings.js         # customer bookings, vendor actions, payment webhook
    ├── users.js            # my profile, admin block/unblock
    ├── customers.js        # customer stats, admin user list
    ├── vendors.js          # vendor dashboard stats
    ├── transactions.js     # admin/vendor transaction lists
    ├── payments.js         # customer booking checkout session
    ├── premium.js          # premium checkout, verify session, Stripe webhook
    └── admin.js            # admin dashboard stats
```

---

## Getting started

### 1. Requirements

- Node.js 20+
- MongoDB database (Atlas works)
- A Stripe account in **test mode**
- The WedPlan Next.js client running

### 2. Install

```bash
npm install
```

### 3. Environment variables

Create a `.env` file in this folder:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:3000

# Stripe (test mode)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

> Never commit `.env`. It is already listed in `.gitignore`.

### 4. Run

```bash
npm run dev     # node --watch index.js
npm start       # production start
```

The API listens on `http://localhost:5000` by default.

### 5. Stripe webhook in local development

```bash
stripe listen --forward-to localhost:5000/payments/webhook
```

Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET`.

---

## API routes

`Header: Authorization: Bearer <jwt>` is required on every private route.

### Public

| Method | Route | Description |
| ------ | ----- | ----------- |
| GET | `/services` | Approved + available services |
| GET | `/services/:id` | One approved + available service |

### Profile

| Method | Route | Who |
| ------ | ----- | --- |
| GET | `/users/me` | Any logged in user |
| PATCH | `/users/me` | Any logged in user (name, image, business name only) |

### Services

| Method | Route | Who |
| ------ | ----- | --- |
| GET | `/services/mine` | Vendor — own services |
| POST | `/services` | Vendor — create (status `pending`, max 3 for free vendors) |
| PATCH | `/services/:id` | Vendor — update own service |
| PATCH | `/services/:id/availability` | Vendor — show/hide own service |
| DELETE | `/services/:id` | Vendor (own) or admin (any) |
| GET | `/services/admin/all` | Admin — every service |
| PATCH | `/services/:id/status` | Admin — approve / reject |

### Bookings

| Method | Route | Who |
| ------ | ----- | --- |
| POST | `/bookings` | Customer — create a request |
| GET | `/bookings/mine` | Customer — own bookings |
| PATCH | `/bookings/:id/cancel` | Customer — cancel own pending booking |
| GET | `/bookings/vendor` | Vendor — requests for own services |
| PATCH | `/bookings/:id/status` | Vendor — accept / reject own requests |
| GET | `/bookings` | Admin — all bookings |

### Dashboards & admin

| Method | Route | Who |
| ------ | ----- | --- |
| GET | `/customers/stats` | Customer |
| GET | `/vendors/stats` | Vendor |
| GET | `/admin/stats` | Admin |
| GET | `/customers` | Admin — all users |
| PATCH | `/users/:id/block` | Admin — block / unblock |
| GET | `/transactions` | Admin — all transactions |
| GET | `/transactions/mine` | Vendor — own transactions |

### Payments

| Method | Route | Who |
| ------ | ----- | --- |
| POST | `/payments/create-checkout-session` | Customer — pay for a booking |
| POST | `/payments/vendor/create-checkout-session` | Vendor — premium plan |
| POST | `/payments/customer/create-checkout-session` | Customer — premium plan |
| GET | `/payments/verify-session` | Logged in user — verify own Stripe session |
| POST | `/payments/webhook` | Stripe only — premium webhook |
| POST | `/api/webhooks/stripe` | Stripe only — booking payment webhook |

---

## Security notes

- All protected routes use `isAuthenticated`; roles use `allowRoles([...])`
- Resource ownership is checked before any update or delete
- Request bodies are validated on the server
- Vendor ids, customer ids and roles always come from the verified token, never from the body
- Blocked users receive `403` on every protected route
- Stripe webhooks are verified with `stripe.webhooks.constructEvent` using the raw body
- Premium is never activated from a frontend success redirect

---

## Creating an admin account

Public sign up can only create customers and vendors. Set the role directly in MongoDB:

```js
db.user.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

---

## Database collections

- `services` — vendorId, title, category, price, location, description, image, images, status, isAvailable, createdAt
- `bookings` — serviceId, vendorId, customerId, eventDate, eventLocation, message, status, createdAt
- `transactions` — vendorId, vendorEmail, plan, amount, currency, stripeSessionId, stripeSubscriptionId, status, createdAt
- `user` — Better Auth users plus `role`, `isBlocked`, `businessName`, `subscriptionPlan`, `subscriptionExpiresAt`
