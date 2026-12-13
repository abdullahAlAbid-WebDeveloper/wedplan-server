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
