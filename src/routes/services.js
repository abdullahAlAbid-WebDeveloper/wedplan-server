// import { Router } from "express";
// import { ObjectId } from "mongodb";
// import { servicesCollection, usersCollection } from "../config/db.js";
// import { isAuthenticated, allowRoles } from "../middleware/auth.js";

// const router = Router();

// // Free vendors can publish only this many services (pending + approved count).
// const FREE_SERVICE_LIMIT = 3;

// // Adds vendorIsPremium to each service, so the website can show a premium badge.
// async function addPremiumVendorFlag(services) {
//   const vendors = await usersCollection.find({ role: "vendor" }).toArray();

//   const premiumVendorIds = new Set();

//   for (const vendor of vendors) {
//     // Premium only counts while the subscription date has not passed.
//     const isPremium =
//       vendor.subscriptionPlan === "premium" &&
//       (!vendor.subscriptionExpiresAt ||
//         new Date(vendor.subscriptionExpiresAt) > new Date());

//     if (isPremium) {
//       premiumVendorIds.add(vendor._id.toString());
//     }
//   }

//   return services.map((service) => ({
//     ...service,
//     vendorIsPremium: premiumVendorIds.has(String(service.vendorId)),
//   }));
// }

// // Public list of services: only approved and available services are visible.
// // Admin uses /services/admin/all and vendors use /services/mine.
// router.get("/", async (req, res) => {
//   const services = await servicesCollection
//     .find({ status: "approved", isAvailable: { $ne: false } })
//     .toArray();

//   const servicesWithPremium = await addPremiumVendorFlag(services);

//   res.send(servicesWithPremium);
// });

// // Admin: every submitted service, newest first.
// router.get(
//   "/admin/all",
//   isAuthenticated,
//   allowRoles(["admin"]),
//   async (req, res) => {
//     const services = await servicesCollection
//       .find()
//       .sort({ createdAt: -1 })
//       .toArray();

//     res.send(services);
//   },
// );

// // Admin: approve or reject one service.
// router.patch(
//   "/:id/status",
//   isAuthenticated,
//   allowRoles(["admin"]),
//   async (req, res) => {
//     const id = req.params.id;

//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: "Invalid service id." });
//     }

//     const status = String(req.body.status || "");

//     if (!["pending", "approved", "rejected"].includes(status)) {
//       return res.status(400).send({ message: "Invalid status." });
//     }

//     const result = await servicesCollection.updateOne(
//       { _id: new ObjectId(id) },
//       { $set: { status } },
//     );

//     if (result.matchedCount === 0) {
//       return res.status(404).send({ message: "Service not found." });
//     }

//     res.send({ success: true, status, message: `Service ${status}.` });
//   },
// );

// // Vendor: my own services (used by the My Services page).
// router.get(
//   "/mine",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const services = await servicesCollection
//       .find({ vendorId: req.user.id })
//       .sort({ createdAt: -1 })
//       .toArray();

//     res.send(services);
//   },
// );

// // Vendor: submit a new service. It waits for admin approval.
// router.post(
//   "/",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const title = String(req.body.title || "").trim();
//     const category = String(req.body.category || "").trim();
//     const location = String(req.body.location || "").trim();
//     const description = String(req.body.description || "").trim();
//     const price = Number(req.body.price);

//     // Vendors can upload more than one image. Empty values are ignored.
//     const images = Array.isArray(req.body.images)
//       ? req.body.images
//           .map((url) => String(url || "").trim())
//           .filter((url) => url !== "")
//       : [];

//     // The first image is also saved in "image" so cards can show a cover.
//     const image = String(req.body.image || "").trim() || images[0] || "";

//     if (image && !images.includes(image)) {
//       images.unshift(image);
//     }

//     if (!title || !category || !location || !description) {
//       return res
//         .status(400)
//         .send({ message: "Please fill in all the service fields." });
//     }

//     if (!price || price <= 0) {
//       return res
//         .status(400)
//         .send({ message: "Price must be greater than zero." });
//     }

//     // Premium works only while the subscription date has not passed.
//     const user = await usersCollection.findOne({
//       _id: new ObjectId(req.user.id),
//     });

//     const isPremium =
//       user?.subscriptionPlan === "premium" &&
//       (!user.subscriptionExpiresAt ||
//         new Date(user.subscriptionExpiresAt) > new Date());

//     // Free vendors can publish a maximum of 3 services.
//     if (!isPremium) {
//       const serviceCount = await servicesCollection.countDocuments({
//         vendorId: req.user.id,
//         status: { $ne: "rejected" },
//       });

//       if (serviceCount >= FREE_SERVICE_LIMIT) {
//         return res.status(403).send({
//           message: `Free vendors can publish up to ${FREE_SERVICE_LIMIT} services. Upgrade to Premium for unlimited services.`,
//           code: "PREMIUM_REQUIRED",
//         });
//       }
//     }

//     const service = {
//       title,
//       category,
//       price,
//       location,
//       description,
//       image,
//       images,
//       // The vendor comes from the verified JWT, not from the browser.
//       vendorId: req.user.id,
//       vendorName: req.user.name,
//       vendorEmail: req.user.email,
//       // New services always wait for admin approval.
//       status: "pending",
//       isAvailable: true,
//       createdAt: new Date(),
//     };

//     const result = await servicesCollection.insertOne(service);

//     res.status(201).send({
//       success: true,
//       message: "Service submitted. Please wait for admin approval.",
//       serviceId: result.insertedId.toString(),
//     });
//   },
// );

// // Vendor: update one of my own services.
// router.patch(
//   "/:id",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const id = req.params.id;

//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: "Invalid service id." });
//     }

//     const service = await servicesCollection.findOne({
//       _id: new ObjectId(id),
//     });

//     if (!service) {
//       return res.status(404).send({ message: "Service not found." });
//     }

//     // A vendor can update only their own service.
//     if (service.vendorId !== req.user.id) {
//       return res
//         .status(403)
//         .send({ message: "You can update only your own services." });
//     }

//     const title = String(req.body.title || "").trim();
//     const category = String(req.body.category || "").trim();
//     const location = String(req.body.location || "").trim();
//     const description = String(req.body.description || "").trim();
//     const price = Number(req.body.price);

//     if (!title || !category || !location || !description) {
//       return res
//         .status(400)
//         .send({ message: "Please fill in all the service fields." });
//     }

//     if (!price || price <= 0) {
//       return res
//         .status(400)
//         .send({ message: "Price must be greater than zero." });
//     }

//     // An empty image means "keep the old image".
//     const image = String(req.body.image || "").trim() || service.image || "";

//     // New image list: replace it when the vendor uploaded new images.
//     const newImages = Array.isArray(req.body.images)
//       ? req.body.images
//           .map((url) => String(url || "").trim())
//           .filter((url) => url !== "")
//       : [];

//     let images = Array.isArray(service.images) ? service.images : [];

//     if (newImages.length > 0) {
//       images = newImages;
//     }

//     // The cover image is always the first image in the list.
//     if (!images.includes(image) && image) {
//       images.unshift(image);
//     }

//     await servicesCollection.updateOne(
//       { _id: new ObjectId(id) },
//       {
//         $set: {
//           title,
//           category,
//           price,
//           location,
//           description,
//           image,
//           images,
//         },
//       },
//     );

//     const updatedService = await servicesCollection.findOne({
//       _id: new ObjectId(id),
//     });

//     res.send({
//       success: true,
//       message: "Service updated successfully.",
//       service: updatedService,
//     });
//   },
// );

// // Vendor: mark one of my own services as available or unavailable.
// router.patch(
//   "/:id/availability",
//   isAuthenticated,
//   allowRoles(["vendor"]),
//   async (req, res) => {
//     const id = req.params.id;

//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: "Invalid service id." });
//     }

//     const service = await servicesCollection.findOne({
//       _id: new ObjectId(id),
//     });

//     if (!service) {
//       return res.status(404).send({ message: "Service not found." });
//     }

//     if (service.vendorId !== req.user.id) {
//       return res
//         .status(403)
//         .send({ message: "You can manage only your own services." });
//     }

//     const isAvailable = Boolean(req.body.isAvailable);

//     await servicesCollection.updateOne(
//       { _id: new ObjectId(id) },
//       { $set: { isAvailable } },
//     );

//     res.send({
//       success: true,
//       isAvailable,
//       message: isAvailable ? "Service is available." : "Service is hidden.",
//     });
//   },
// );

// // Vendor: delete one of my own services. Admin can delete any service.
// router.delete("/:id", isAuthenticated, async (req, res) => {
//   const id = req.params.id;

//   if (!["vendor", "admin"].includes(req.user.role)) {
//     return res
//       .status(403)
//       .send({ message: "You are not allowed to delete services." });
//   }

//   if (!ObjectId.isValid(id)) {
//     return res.status(400).send({ message: "Invalid service id." });
//   }

//   const service = await servicesCollection.findOne({ _id: new ObjectId(id) });

//   if (!service) {
//     return res.status(404).send({ message: "Service not found." });
//   }

//   // A vendor can delete only their own service.
//   if (req.user.role === "vendor" && service.vendorId !== req.user.id) {
//     return res
//       .status(403)
//       .send({ message: "You can delete only your own services." });
//   }

//   await servicesCollection.deleteOne({ _id: new ObjectId(id) });

//   res.send({ success: true, message: "Service deleted successfully." });
// });

// // Public: one approved and available service by its id.
// // Pending or rejected services are never shown to customers.
// router.get("/:id", async (req, res) => {
//   const id = req.params.id;

//   if (!ObjectId.isValid(id)) {
//     return res.status(400).send({ message: "Invalid service id." });
//   }

//   const service = await servicesCollection.findOne({
//     _id: new ObjectId(id),
//     status: "approved",
//     isAvailable: { $ne: false },
//   });

//   if (!service) {
//     return res
//       .status(404)
//       .send({ message: "Service not found or it is not available." });
//   }

//   // Show the premium badge when this vendor is on the premium plan.
//   const [serviceWithPremium] = await addPremiumVendorFlag([service]);

//   res.send(serviceWithPremium);
// });

// export default router;
