// import { Router } from "express";
// import { ObjectId } from "mongodb";
// import {
//   bookingsCollection,
//   servicesCollection,
//   usersCollection,
// } from "../config/db.js";
// import { isAuthenticated, allowRoles } from "../middleware/auth.js";

// const router = Router();

// // Vendor: numbers shown on the vendor dashboard.
// router.get(
//   "/stats",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const vendorId = req.user.id;

//     const totalServices = await servicesCollection.countDocuments({
//       vendorId,
//     });

//     const activeServices = await servicesCollection.countDocuments({
//       vendorId,
//       status: "approved",
//       isAvailable: { $ne: false },
//     });

//     const pendingBookings = await bookingsCollection.countDocuments({
//       vendorId,
//       status: "pending",
//     });

//     const acceptedBookings = await bookingsCollection.countDocuments({
//       vendorId,
//       status: "accepted",
//     });

//     const user = await usersCollection.findOne({
//       _id: new ObjectId(vendorId),
//     });

//     // Premium only counts while the subscription date has not passed.
//     const isPremium =
//       user?.subscriptionPlan === "premium" &&
//       (!user.subscriptionExpiresAt ||
//         new Date(user.subscriptionExpiresAt) > new Date());

//     res.send({
//       totalServices,
//       activeServices,
//       pendingBookings,
//       acceptedBookings,
//       subscriptionPlan: isPremium ? "premium" : "free",
//     });
//   },
// );

// export default router;
