// import { Router } from "express";
// import { transactionsCollection, usersCollection } from "../config/db.js";
// import { stripe } from "../config/stripe.js";
// import { isAuthenticated, allowRoles } from "../middleware/auth.js";

// const router = Router();

// const VENDOR_PREMIUM_PRICE = 1900; // $19.00

// // Prices for the customer premium plans.
// const customerPlans = {
//   monthly: {
//     name: "Customer Premium - Monthly",
//     amount: 900, // $9.00
//   },
//   yearly: {
//     name: "Customer Premium - Yearly",
//     amount: 9000, // $90.00
//   },
// };

// // Save the transaction and make the buyer premium.
// // This runs only after Stripe confirms the payment.
// async function activatePaidSession(session) {
//   const metadata = session.metadata || {};

//   const isVendor = metadata.type === "vendor-premium";
//   const isCustomer = metadata.type === "customer-premium";

//   if (!isVendor && !isCustomer) {
//     return;
//   }

//   // Never save the same transaction twice.
//   const existing = await transactionsCollection.findOne({
//     stripeSessionId: session.id,
//   });

//   if (existing) {
//     return;
//   }

//   await transactionsCollection.insertOne({
//     vendorId: metadata.vendorId || null,
//     vendorEmail: metadata.userEmail || "",
//     plan: isVendor ? "vendor-premium" : metadata.plan || "premium",
//     amount: (session.amount_total || 0) / 100,
//     currency: session.currency || "usd",
//     stripeSessionId: session.id,
//     stripeSubscriptionId: session.subscription || "",
//     status: "success",
//     createdAt: new Date(),
//   });

//   // Vendor premium and customer yearly last one year, monthly lasts one month.
//   const expiresAt = new Date();

//   if (isVendor || metadata.plan === "yearly") {
//     expiresAt.setFullYear(expiresAt.getFullYear() + 1);
//   } else {
//     expiresAt.setMonth(expiresAt.getMonth() + 1);
//   }

//   await usersCollection.updateOne(
//     { email: metadata.userEmail },
//     {
//       $set: {
//         subscriptionPlan: "premium",
//         subscriptionExpiresAt: expiresAt,
//       },
//     },
//   );
// }

// // Turn premium off when Stripe reports a cancelled subscription or a failed payment.
// // The vendor email is found from the transaction saved when the payment succeeded.
// async function deactivatePremium(subscriptionId, email) {
//   let userEmail = email || "";

//   if (subscriptionId) {
//     const transaction = await transactionsCollection.findOne({
//       stripeSubscriptionId: subscriptionId,
//     });

//     if (transaction) {
//       userEmail = transaction.vendorEmail || userEmail;
//     }
//   }

//   if (!userEmail) {
//     return;
//   }

//   await usersCollection.updateOne(
//     { email: userEmail },
//     {
//       $set: {
//         subscriptionPlan: "free",
//         subscriptionExpiresAt: null,
//       },
//     },
//   );
// }

// // Vendor premium checkout.
// router.post(
//   "/vendor/create-checkout-session",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

//     const session = await stripe.checkout.sessions.create({
//       line_items: [
//         {
//           price_data: {
//             currency: "usd",
//             unit_amount: VENDOR_PREMIUM_PRICE,
//             product_data: {
//               name: "WedPlan Vendor Premium",
//             },
//           },
//           quantity: 1,
//         },
//       ],
//       mode: "payment",
//       customer_email: req.user.email,
//       success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
//       cancel_url: `${clientUrl}/payment/cancel`,
//       metadata: {
//         type: "vendor-premium",
//         vendorId: req.user.id,
//         userEmail: req.user.email,
//         plan: "premium",
//       },
//     });

//     res.send({ success: true, url: session.url });
//   },
// );

// // Customer premium checkout.
// router.post(
//   "/customer/create-checkout-session",
//   isAuthenticated,
//   allowRoles(["customer"]),
//   async (req, res) => {
//     const plan = String(req.body.plan || "");
//     const selectedPlan = customerPlans[plan];

//     if (!selectedPlan) {
//       return res
//         .status(400)
//         .send({ message: "Please select a valid premium plan." });
//     }

//     const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

//     const session = await stripe.checkout.sessions.create({
//       line_items: [
//         {
//           price_data: {
//             currency: "usd",
//             unit_amount: selectedPlan.amount,
//             product_data: {
//               name: selectedPlan.name,
//             },
//           },
//           quantity: 1,
//         },
//       ],
//       mode: "payment",
//       customer_email: req.user.email,
//       success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
//       cancel_url: `${clientUrl}/payment/cancel`,
//       metadata: {
//         type: "customer-premium",
//         userEmail: req.user.email,
//         plan,
//       },
//     });

//     res.send({ success: true, url: session.url });
//   },
// );

// // The payment success page calls this.
// // We ask Stripe if the session is really paid, so the frontend cannot fake it.
// router.get("/verify-session", isAuthenticated, async (req, res) => {
//   const sessionId = String(req.query.session_id || "");

//   if (!sessionId) {
//     return res.status(400).send({ message: "Missing Stripe session id." });
//   }

//   let session;

//   try {
//     session = await stripe.checkout.sessions.retrieve(sessionId);
//   } catch {
//     return res
//       .status(400)
//       .send({ message: "We could not find this payment session." });
//   }

//   const metadata = session.metadata || {};

//   // A user can only activate their own payment.
//   if (metadata.userEmail !== req.user.email) {
//     return res
//       .status(403)
//       .send({ message: "This payment belongs to another user." });
//   }

//   if (session.payment_status !== "paid") {
//     return res
//       .status(400)
//       .send({ message: "This payment is not confirmed yet." });
//   }

//   await activatePaidSession(session);

//   res.send({ success: true, message: "Premium activated successfully." });
// });

// // Stripe webhook for premium payments.
// // Stripe calls this route, so there is no JWT. The signature is the proof.
// export async function handleStripeWebhook(req, res) {
//   const signature = req.headers["stripe-signature"];

//   if (!process.env.STRIPE_WEBHOOK_SECRET) {
//     return res.status(400).send({ message: "Webhook secret is not set." });
//   }

//   let event;

//   try {
//     event = stripe.webhooks.constructEvent(
//       req.body,
//       signature,
//       process.env.STRIPE_WEBHOOK_SECRET,
//     );
//   } catch {
//     return res.status(400).send({ message: "Invalid webhook signature." });
//   }

//   if (event.type === "checkout.session.completed") {
//     const session = event.data.object;

//     if (session.payment_status === "paid") {
//       await activatePaidSession(session);
//     }
//   }

//   // The vendor cancelled the subscription, so premium stops right away.
//   if (event.type === "customer.subscription.deleted") {
//     const subscription = event.data.object;

//     await deactivatePremium(subscription.id, subscription.customer_email || "");
//   }

//   // A failed renewal also removes premium access.
//   if (event.type === "invoice.payment_failed") {
//     const invoice = event.data.object;

//     await deactivatePremium(invoice.subscription || "", invoice.customer_email || "");
//   }

//   res.send({ received: true });
// }

// export default router;
