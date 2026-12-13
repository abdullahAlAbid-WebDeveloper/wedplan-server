// import { Router } from "express";
// import { transactionsCollection, usersCollection } from "../config/db.js";
// import { isAuthenticated, allowRoles } from "../middleware/auth.js";

// const router = Router();

// // Admin: every transaction on the site.
// router.get("/", isAuthenticated, allowRoles(["admin"]), async (req, res) => {
//   const transactions = await transactionsCollection
//     .find()
//     .sort({ createdAt: -1 })
//     .toArray();

//   // Load all vendor names once, so every row can show who paid.
//   const vendors = await usersCollection
//     .find({ role: "vendor" })
//     .project({ name: 1 })
//     .toArray();

//   const vendorNames = {};

//   for (const vendor of vendors) {
//     vendorNames[vendor._id.toString()] = vendor.name;
//   }

//   // Add the vendor name to each transaction (empty when the vendor is gone).
//   const transactionsWithNames = transactions.map((transaction) => ({
//     ...transaction,
//     vendorName: vendorNames[String(transaction.vendorId)] || "",
//   }));

//   res.send(transactionsWithNames);
// });

// // Vendor: my own transactions.
// router.get(
//   "/mine",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const transactions = await transactionsCollection
//       .find({ vendorId: req.user.id })
//       .sort({ createdAt: -1 })
//       .toArray();

//     res.send(transactions);
//   },
// );

// export default router;
