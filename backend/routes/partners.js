const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");

function mapPartner(user) {
  if (!user) return null;

  const name = user.displayName || [user.firstName, user.lastName].filter(Boolean).join(" ");

  return {
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    name: name || user.email,
    email: user.email,
    phone: user.phone,
    status: user.status,
    accountType: user.accountType,
    role: user.role,
    partnerProfile: user.partnerProfile || {},
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

router.use(authenticate);

router.get("/", async (req, res) => {
  try {
    let partnersQuery;

    if (req.user.role === "superadmin") {
      partnersQuery = { role: "admin" };
    } else if (req.user.role === "admin") {
      partnersQuery = { _id: req.user.id };
    } else {
      return res.status(403).json({ success: false, message: "Insufficient privileges" });
    }

    const partners = await User.find(partnersQuery)
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, data: partners.map((partner) => mapPartner(partner)) });
  } catch (error) {
    console.error("Fetch partners error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch partners" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role !== "superadmin" && req.user.id.toString() !== id) {
      return res.status(403).json({ success: false, message: "Insufficient privileges" });
    }

    const partner = await User.findOne({ _id: id, role: "admin" }).lean();
    if (!partner) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    return res.json({ success: true, data: mapPartner(partner) });
  } catch (error) {
    console.error("Fetch partner error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch partner" });
  }
});

router.post("/", authorize("superadmin"), async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      displayName,
      email,
      password,
      phone,
      partnerProfile = {},
      metadata,
    } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "A user with this email already exists" });
    }

    const partner = new User({
      firstName,
      lastName,
      displayName,
      email,
      password,
      phone,
      role: "admin",
      status: "active",
      partnerProfile,
    });

    if (metadata) {
      partner.metadata = metadata;
    }

    await partner.save();

    return res.status(201).json({ success: true, data: mapPartner(partner) });
  } catch (error) {
    console.error("Create partner error:", error);
    return res.status(500).json({ success: false, message: "Failed to create partner" });
  }
});

router.put("/:id", authorize("superadmin"), async (req, res) => {
  try {
    const { id } = req.params;

    const allowedFields = [
      "firstName",
      "lastName",
      "displayName",
      "phone",
      "status",
      "partnerProfile",
      "metadata",
      "timezone",
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.status && !["active", "suspended", "invited"].includes(updates.status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    if (updates.status === "suspended") {
      updates.suspendedAt = new Date();
    }

    if (updates.status === "active") {
      updates.suspendedAt = null;
    }

    const partner = await User.findOne({ _id: id, role: "admin" });
    if (!partner) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    Object.entries(updates).forEach(([key, value]) => {
      partner[key] = value;
    });

    await partner.save();

    return res.json({ success: true, data: mapPartner(partner) });
  } catch (error) {
    console.error("Update partner error:", error);
    return res.status(500).json({ success: false, message: "Failed to update partner" });
  }
});

router.patch("/:id/reset-password", authorize("superadmin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    const partner = await User.findOne({ _id: id, role: "admin" });
    if (!partner) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    partner.password = password;
    await partner.save();

    return res.json({ success: true, message: "Partner password updated" });
  } catch (error) {
    console.error("Reset partner password error:", error);
    return res.status(500).json({ success: false, message: "Failed to reset password" });
  }
});

router.delete("/:id", authorize("superadmin"), async (req, res) => {
  try {
    const { id } = req.params;

    const partner = await User.findOne({ _id: id, role: "admin" });
    if (!partner) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    await partner.deleteOne();

    return res.json({ success: true, message: "Partner deleted successfully" });
  } catch (error) {
    console.error("Delete partner error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete partner" });
  }
});

module.exports = router;

