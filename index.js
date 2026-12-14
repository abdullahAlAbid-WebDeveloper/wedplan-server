import express from "express";
import cors from "cors";
import "dotenv/config";

import { connectToMongoDB } from "./src/config/db.js";
import { handleBookingPaymentWebhook } from "./src/routes/bookings.js";
import { handleStripeWebhook } from "./src/routes/premium.js";

import servicesRouter from "./src/routes/services.js";
import bookingsRouter from "./src/routes/bookings.js";
import usersRouter from "./src/routes/users.js";
import customersRouter from "./src/routes/customers.js";
import transactionsRouter from "./src/routes/transactions.js";
import paymentsRouter from "./src/routes/payments.js";
import premiumRouter from "./src/routes/premium.js";
import adminRouter from "./src/routes/admin.js";
import vendorsRouter from "./src/routes/vendors.js";

const app = express();

app.use(cors());

// Stripe needs the raw body to check the webhook signature.
// These two routes must come before express.json().
app.post(
  "/payments/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook,
);

app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  handleBookingPaymentWebhook,
);

app.use(express.json());

// All API routes.
app.use("/services", servicesRouter);
app.use("/bookings", bookingsRouter);
app.use("/users", usersRouter);
app.use("/customers", customersRouter);
app.use("/transactions", transactionsRouter);
app.use("/payments", paymentsRouter);
app.use("/payments", premiumRouter);
app.use("/admin", adminRouter);
app.use("/vendors", vendorsRouter);

// A small success page for the API root.
// Opening https://your-server-url/ in a browser shows this page.
app.get("/", (req, res) => {
  res.type("html").send(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>WedPlan API</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: #FFFBF7;
        color: #3F3330;
        font-family: "Segoe UI", Arial, sans-serif;
      }
      .card {
        width: 100%;
        max-width: 520px;
        padding: 44px 32px;
        border: 1px solid #EADFD3;
        border-radius: 20px;
        background: #ffffff;
        box-shadow: 0 10px 30px rgba(139, 46, 63, 0.08);
        text-align: center;
      }
      .check {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 74px;
        height: 74px;
        margin: 0 auto 22px;
        border-radius: 50%;
        background: #E7F6EC;
        border: 1px solid #BFE6CB;
      }
      .check svg {
        width: 36px;
        height: 36px;
        stroke: #2F9E5E;
      }
      .badge {
        display: inline-block;
        padding: 6px 14px;
        border-radius: 999px;
        background: #F6EDE6;
        color: #8B2E3F;
        font-size: 12px;
        letter-spacing: 0.5px;
        text-transform: uppercase;
      }
      h1 {
        margin: 16px 0 10px;
        font-size: 28px;
        color: #3F3330;
      }
      p {
        margin: 0;
        color: #7A6A62;
        font-size: 15px;
        line-height: 1.6;
      }
      footer {
        margin-top: 30px;
        padding-top: 18px;
        border-top: 1px solid #EADFD3;
        color: #7A6A62;
        font-size: 12px;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="check">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="2.5"
             stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>

      <span class="badge">WedPlan API</span>
      <h1>Server is Running</h1>
      <p>The WedPlan backend is up and connected successfully.</p>

      <footer>WedPlan &middot; Wedding planning made simple</footer>
    </main>
  </body>
</html>`);
});

// Any unknown route.
app.use((req, res) => {
  res.status(404).send({ message: "Route not found." });
});

// One place for unexpected errors, so the server never crashes silently.
app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(500).send({ message: "Something went wrong on the server." });
});

await connectToMongoDB();

const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});


export default app;