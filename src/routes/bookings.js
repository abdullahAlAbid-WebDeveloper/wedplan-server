// import { Router } from "express";
// import { ObjectId } from "mongodb";
// import {
//   bookingsCollection,
//   servicesCollection,
//   usersCollection,
// } from "../config/db.js";
// import { stripe } from "../config/stripe.js";
// import { isAuthenticated, allowRoles } from "../middleware/auth.js";

// const router = Router();

// // Free customers can send only this many booking requests.
// const FREE_BOOKING_LIMIT = 3;

// // Customer creates a booking request.
// router.post("/", isAuthenticated, allowRoles(["customer"]), async (req, res) => {
//   const { serviceId, eventDate, eventLocation, message } = req.body;

//   if (!ObjectId.isValid(serviceId)) {
//     return res.status(400).send({ message: "Invalid service id." });
//   }

//   if (!eventDate || !eventLocation) {
//     return res
//       .status(400)
//       .send({ message: "Event date and location are required." });
//   }

//   // The date must be a real date, for example 2026-12-25.
//   if (Number.isNaN(new Date(eventDate).getTime())) {
//     return res.status(400).send({ message: "Please choose a valid event date." });
//   }

//   const service = await servicesCollection.findOne({
//     _id: new ObjectId(serviceId),
//   });

//   if (!service) {
//     return res.status(404).send({ message: "Service not found." });
//   }

//   // Only approved and active services can be booked.
//   if (service.status !== "approved" || service.isAvailable === false) {
//     return res
//       .status(400)
//       .send({ message: "This service is not available for booking." });
//   }

//   if (service.vendorId === req.user.id) {
//     return res
//       .status(400)
//       .send({ message: "You cannot book your own service." });
//   }

//   // The same customer cannot book the same service twice for the same date.
//   const duplicate = await bookingsCollection.findOne({
//     serviceId,
//     customerId: req.user.id,
//     eventDate,
//     status: { $in: ["pending", "accepted"] },
//   });

//   if (duplicate) {
//     return res.status(400).send({
//       message: "You already have an active booking for this service and date.",
//     });
//   }

//   const user = await usersCollection.findOne({
//     _id: new ObjectId(req.user.id),
//   });

//   // Premium works only while the subscription date has not passed.
//   const isPremium =
//     user?.subscriptionPlan === "premium" &&
//     (!user.subscriptionExpiresAt ||
//       new Date(user.subscriptionExpiresAt) > new Date());

//   if (!isPremium) {
//     const bookingCount = await bookingsCollection.countDocuments({
//       customerId: req.user.id,
//     });

//     if (bookingCount >= FREE_BOOKING_LIMIT) {
//       return res.status(403).send({
//         message: `Free customers can book up to ${FREE_BOOKING_LIMIT} services. Upgrade to premium to book more.`,
//         code: "PREMIUM_REQUIRED",
//       });
//     }
//   }

//   const booking = {
//     serviceId,
//     serviceName: service.title,
//     serviceImage: service.image || service.images?.[0] || "",
//     vendorId: service.vendorId,
//     vendorName: service.vendorName || "",
//     customerId: req.user.id,
//     customerName: req.user.name,
//     customerEmail: req.user.email,
//     eventDate,
//     eventLocation,
//     message: message || "",
//     status: "pending",
//     createdAt: new Date(),
//   };

//   const result = await bookingsCollection.insertOne(booking);

//   res.status(201).send({
//     success: true,
//     message: "Booking request sent successfully.",
//     bookingId: result.insertedId.toString(),
//   });
// });

// // Customer: my own bookings.
// router.get(
//   "/mine",
//   isAuthenticated,
//   allowRoles(["customer"]),
//   async (req, res) => {
//     const bookings = await bookingsCollection
//       .find({ customerId: req.user.id })
//       .sort({ createdAt: -1 })
//       .toArray();

//     res.send(bookings);
//   },
// );

// // Vendor: booking requests sent to this vendor.
// router.get(
//   "/vendor",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const bookings = await bookingsCollection
//       .find({ vendorId: req.user.id })
//       .sort({ createdAt: -1 })
//       .toArray();

//     res.send(bookings);
//   },
// );

// // Admin: every booking on the site.
// router.get("/", isAuthenticated, allowRoles(["admin"]), async (req, res) => {
//   const bookings = await bookingsCollection
//     .find()
//     .sort({ createdAt: -1 })
//     .toArray();

//   res.send(bookings);
// });

// // Vendor: accept or reject a pending request.
// router.patch(
//   "/:id/status",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const id = req.params.id;
//     const status = req.body.status;

//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: "Invalid booking id." });
//     }

//     if (!["accepted", "rejected"].includes(status)) {
//       return res.status(400).send({ message: "Invalid status." });
//     }

//     const booking = await bookingsCollection.findOne({
//       _id: new ObjectId(id),
//     });

//     if (!booking) {
//       return res.status(404).send({ message: "Booking not found." });
//     }

//     if (booking.vendorId !== req.user.id) {
//       return res
//         .status(403)
//         .send({ message: "You cannot manage this booking." });
//     }

//     if (booking.status !== "pending") {
//       return res
//         .status(400)
//         .send({ message: "This booking has already been processed." });
//     }

//     await bookingsCollection.updateOne(
//       { _id: new ObjectId(id) },
//       { $set: { status } },
//     );

//     res.send({ success: true, message: `Booking ${status}.` });
//   },
// );

// // Customer: cancel my own pending booking.
// // The booking stays in the database with the status "cancelled", so the
// // customer, the vendor and the admin still keep the booking history.
// router.patch(
//   "/:id/cancel",
//   isAuthenticated,
//   allowRoles(["customer"]),
//   async (req, res) => {
//     const id = req.params.id;

//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: "Invalid booking id." });
//     }

//     const booking = await bookingsCollection.findOne({
//       _id: new ObjectId(id),
//     });

//     if (!booking) {
//       return res.status(404).send({ message: "Booking not found." });
//     }

//     // A customer can cancel only their own booking.
//     if (booking.customerId !== req.user.id) {
//       return res
//         .status(403)
//         .send({ message: "You cannot cancel this booking." });
//     }

//     // Accepted, rejected and cancelled bookings can no longer be cancelled.
//     if (booking.status !== "pending") {
//       return res.status(400).send({
//         message: `This booking is already ${booking.status} and cannot be cancelled.`,
//       });
//     }

//     await bookingsCollection.updateOne(
//       { _id: new ObjectId(id) },
//       { $set: { status: "cancelled" } },
//     );

//     res.send({ success: true, message: "Booking cancelled." });
//   },
// );
// // 
// // Stripe webhook: shop payment for a booking is paid.
// // This route is called by Stripe, so there is no JWT. The signature is the proof.
// export async function handleBookingPaymentWebhook(req, res) {
//   const signature = req.headers["stripe-signature"];
//   let event;

//   try {
//     event = stripe.webhooks.constructEvent(
//       req.body,
//       signature,
//       process.env.STRIPE_WEBHOOK_SECRET,
//     );
//   } catch (error) {
//     return res
//       .status(400)
//       .send({ message: `Webhook error: ${error.message}` });
//   }

//   if (event.type === "checkout.session.completed") {
//     const session = event.data.object;
//     const bookingId = session.metadata?.bookingId;

//     // Only a really paid session can mark the booking as paid.
//     if (
//       bookingId &&
//       session.payment_status === "paid" &&
//       ObjectId.isValid(bookingId)
//     ) {
//       await bookingsCollection.updateOne(
//         { _id: new ObjectId(bookingId) },
//         { $set: { paymentStatus: "paid" } },
//       );
//     }
//   }

//   res.send({ received: true });
// }

// export default router;
