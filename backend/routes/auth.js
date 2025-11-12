const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { authenticate, generateToken } = require("../middleware/auth");

const ADMIN_REGISTRATION_CODE = process.env.ADMIN_REGISTRATION_CODE || null;

function sanitizeUser(userDoc) {
  const data = userDoc.safeObject();
  data.id = data._id;
  delete data._id;
  delete data.__v;
  return data;
}

router.post("/register", async (req, res) => {
  try {
    const { firstName, lastName, displayName, email, password, role = "admin", registrationCode } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    if (ADMIN_REGISTRATION_CODE && registrationCode !== ADMIN_REGISTRATION_CODE) {
      return res.status(403).json({ success: false, message: "Invalid registration code" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "User with this email already exists" });
    }

    const allowedRoles = ["superadmin", "admin"];
    const normalizedRole = allowedRoles.includes(role) ? role : "admin";

    const user = new User({
      firstName,
      lastName,
      displayName,
      email,
      password,
      role: normalizedRole,
      status: "active",
    });

    await user.save();

    const token = generateToken(user);
    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({ success: false, message: "Failed to register user" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ success: false, message: "Account suspended, please contact support" });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = generateToken(user);

    return res.json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Failed to login" });
  }
});

router.get("/me", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.json({ success: true, user: sanitizeUser(user) });
  } catch (error) {
    console.error("Fetch current user error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch user" });
  }
});

router.post("/logout", authenticate, (req, res) => {
  return res.json({ success: true, message: "Logged out successfully" });
});

module.exports = router;
