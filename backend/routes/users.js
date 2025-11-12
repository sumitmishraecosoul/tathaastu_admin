const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");

const ALLOWED_ROLES = ["superadmin", "admin", "content-manager", "support"];

function mapUser(user) {
  if (!user) return null;

  return {
    id: user._id?.toString?.() || user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    accountType: user.accountType,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    suspendedAt: user.suspendedAt,
    metadata: user.metadata || {},
  };
}

router.use(authenticate, authorize(...ALLOWED_ROLES));

// Get all users
router.get("/", async (req, res) => {
  try {
    const { search, role, status } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { displayName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (role) {
      query.role = role;
    }

    if (status) {
      query.status = status;
    }

    const users = await User.find(query).sort({ createdAt: -1 }).lean();
    const data = users.map((user) => mapUser(user));

    return res.json({ success: true, data });
  } catch (error) {
    console.error("Fetch users error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch users" });
  }
});

// Get single user
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.json({ success: true, data: mapUser(user) });
  } catch (error) {
    console.error("Fetch user error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch user" });
  }
});

// Update user
router.put("/:id", async (req, res) => {
  try {
    const allowedFields = ["firstName", "lastName", "displayName", "email", "phone", "role", "status", "metadata", "timezone"];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.status) {
      if (!["active", "suspended", "invited"].includes(updates.status)) {
        return res.status(400).json({ success: false, message: "Invalid status value" });
      }

      updates.suspendedAt = updates.status === "suspended" ? new Date() : null;
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    Object.entries(updates).forEach(([key, value]) => {
      user[key] = value;
    });

    await user.save();

    return res.json({ success: true, data: mapUser(user) });
  } catch (error) {
    console.error("Update user error:", error);
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "Email already in use" });
    }
    return res.status(500).json({ success: false, message: "Failed to update user" });
  }
});

// Toggle user status
router.patch("/:id/toggle-status", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.status === "suspended") {
      user.status = "active";
      user.suspendedAt = null;
    } else {
      user.status = "suspended";
      user.suspendedAt = new Date();
    }

    await user.save();

    return res.json({ success: true, data: mapUser(user) });
  } catch (error) {
    console.error("Toggle user status error:", error);
    return res.status(500).json({ success: false, message: "Failed to toggle user status" });
  }
});

module.exports = router;
