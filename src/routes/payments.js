// import { Router } from "express";
// import { ObjectId } from "mongodb";
// import { bookingsCollection, servicesCollection } from "../config/db.js";
// import { stripe } from "../config/stripe.js";
// import { isAuthenticated, allowRoles } from "../middleware/auth.js";

// const router = Router();

// // Customer: pay for a service with Stripe Checkout.
// // A booking is created first, then Stripe takes the payment.
// router.post(
//   "/create-checkout-session",
//   isAuthenticated,
//   allowRoles(["customer"]),
//   async (req, res) => {
//     const serviceId = req.body.serviceId;

//     // The customer comes from the verified JWT, never from the request body.
//     const userId = req.user.id;
//     const userEmail = req.user.email;

//     if (!ObjectId.isValid(serviceId)) {
//       return res.status(400).send({ message: "Invalid service id." });
//     }

//     const service = await servicesCollection.findOne({
//       _id: new ObjectId(serviceId),
//     });

//     if (!service) {
//       return res.status(404).send({ message: "Service not found." });
//     }

//     const booking = {
//       serviceId,
//       serviceName: service.title,
//       vendorId: service.vendorId || "",
//       vendorName: service.vendorName || "",
//       customerId: userId,
//       customerEmail: userEmail,
//       status: "pending",
//       createdAt: new Date(),
//     };

//     const result = await bookingsCollection.insertOne(booking);
//     const bookingId = result.insertedId.toString();

//     const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

//     const session = await stripe.checkout.sessions.create({
//       line_items: [
//         {
//           price_data: {
//             currency: "usd",
//             unit_amount: Math.round(Number(service.price) * 100),
//             product_data: {
//               name: service.title,
//               description: service.description,
//             },
//           },
//           quantity: 1,
//         },
//       ],
//       mode: "payment",
//       customer_email: userEmail,
//       success_url: `${clientUrl}/payment/success?bookingId=${bookingId}`,
//       cancel_url: `${clientUrl}/payment/cancel`,
//       metadata: {
//         bookingId,
//         userId,
//       },
//     });

//     res.send({
//       success: true,
//       message: "Checkout session created successfully.",
//       data: {
//         redirectUrl: session.url,
//       },
//     });
//   },
// );

// export default router;
