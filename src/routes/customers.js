// import { Router } from "express";
// import { bookingsCollection, usersCollection } from "../config/db.js";
// import { isAuthenticated, allowRoles } from "../middleware/auth.js";

// const router = Router();

// // Customer: numbers shown on the customer dashboard.
// router.get(
//   "/stats",
//   isAuthenticated,
//   allowRoles(["customer"]),
//   async (req, res) => {
//     const customerId = req.user.id;

//     const totalBookings = await bookingsCollection.countDocuments({
//       customerId,
//     });

//     const pendingBookings = await bookingsCollection.countDocuments({
//       customerId,
//       status: "pending",
//     });

//     const acceptedBookings = await bookingsCollection.countDocuments({
//       customerId,
//       status: "accepted",
//     });

//     const rejectedBookings = await bookingsCollection.countDocuments({
//       customerId,
//       status: "rejected",
//     });

//     res.send({
//       totalBookings,
//       pendingBookings,
//       acceptedBookings,
//       rejectedBookings,
//     });
//   },
// );

// // Admin: list of every user (the Manage Users page).
// router.get("/", isAuthenticated, allowRoles(["admin"]), async (req, res) => {
//   const users = await usersCollection.find().toArray();

//   res.send({
//     success: true,
//     data: users,
//     message: "Users fetched successfully.",
//   });
// });

// export default router;
