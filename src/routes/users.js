import { Router } from "express";
import { ObjectId } from "mongodb";
import { usersCollection } from "../config/db.js";
import { isAuthenticated, allowRoles } from "../middleware/auth.js";

const router = Router();

// Logged in user's own profile.
router.get("/me", isAuthenticated, async (req, res) => {
  const user = await usersCollection.findOne({
    _id: new ObjectId(req.user.id),
  });

  if (!user) {
    return res.status(404).send({ message: "User not found." });
  }

  // Premium only counts while the subscription date has not passed.
  const isPremiumExpired =
    user.subscriptionPlan === "premium" &&
    user.subscriptionExpiresAt &&
    new Date(user.subscriptionExpiresAt) <= new Date();

  res.send({
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    image: user.image || "",
    role: user.role || "customer",
    businessName: user.businessName || "",
    subscriptionPlan: isPremiumExpired ? "free" : user.subscriptionPlan || "free",
    subscriptionExpiresAt: user.subscriptionExpiresAt || null,
  });
});

// Logged in user updates their own safe fields.
// Role and subscription are never taken from the request body.
router.patch("/me", isAuthenticated, async (req, res) => {
  const updates = {};

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();

    if (!name) {
      return res.status(400).send({ message: "Name cannot be empty." });
    }

    updates.name = name;
  }

  if (req.body.image !== undefined) {
    updates.image = String(req.body.image);
  }

  // Only vendors can have a business name.
  if (req.body.businessName !== undefined && req.user.role === "vendor") {
    updates.businessName = String(req.body.businessName);
  }

  await usersCollection.updateOne(
    { _id: new ObjectId(req.user.id) },
    { $set: updates },
  );

  res.send({ success: true, message: "Profile updated successfully." });
});

// Admin: list of every user.
router.get("/", isAuthenticated, allowRoles(["admin"]), async (req, res) => {
  const users = await usersCollection
    .find()
    .project({
      name: 1,
      email: 1,
      image: 1,
      role: 1,
      isBlocked: 1,
      subscriptionPlan: 1,
      businessName: 1,
      createdAt: 1,
    })
    .sort({ createdAt: -1 })
    .toArray();

  res.send(users);
});

// Admin: block or unblock a user.
router.patch(
  "/:id/block",
  isAuthenticated,
  allowRoles(["admin"]),
  async (req, res) => {
    const id = req.params.id;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid user id." });
    }

    if (id === req.user.id) {
      return res
        .status(400)
        .send({ message: "You cannot block your own account." });
    }

    const user = await usersCollection.findOne({ _id: new ObjectId(id) });

    if (!user) {
      return res.status(404).send({ message: "User not found." });
    }

    const isBlocked = Boolean(req.body.isBlocked);

    await usersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { isBlocked } },
    );

    res.send({
      success: true,
      message: isBlocked ? "User blocked." : "User unblocked.",
    });
  },
);

export default router;
