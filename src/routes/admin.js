// import { Router } from "express";
// import {
//   servicesCollection,
//   transactionsCollection,
//   usersCollection,
// } from "../config/db.js";
// import { isAuthenticated, allowRoles } from "../middleware/auth.js";

// const router = Router();

// // Admin: numbers shown on the admin dashboard.
// router.get("/stats", isAuthenticated, allowRoles(["admin"]), async (req, res) => {
//   const totalUsers = await usersCollection.countDocuments({});
//   const totalVendors = await usersCollection.countDocuments({ role: "vendor" });
//   const totalCustomers = await usersCollection.countDocuments({
//     role: "customer",
//   });

//   const totalServices = await servicesCollection.countDocuments({});
//   const pendingServices = await servicesCollection.countDocuments({
//     status: "pending",
//   });

//   const totalTransactions = await transactionsCollection.countDocuments({});

//   res.send({
//     totalUsers,
//     totalVendors,
//     totalCustomers,
//     totalServices,
//     pendingServices,
//     totalTransactions,
//   });
// });

// export default router;
