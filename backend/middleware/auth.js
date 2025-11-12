const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET || "development-secret";

function createUnauthorizedResponse(res, message = "Authentication required") {
  return res.status(401).json({ success: false, message });
}

exports.authenticate = async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return createUnauthorizedResponse(res);
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.sub || decoded.id).lean();

    if (!user) {
      return createUnauthorizedResponse(res, "User not found");
    }

    if (user.status === "suspended") {
      return res.status(403).json({ success: false, message: "Account suspended" });
    }

    req.user = {
      id: user._id,
      role: user.role,
      status: user.status,
      email: user.email,
      name: user.displayName || [user.firstName, user.lastName].filter(Boolean).join(" "),
    };

    return next();
  } catch (error) {
    return createUnauthorizedResponse(res, error.message.includes("expired") ? "Session expired" : "Invalid token");
  }
};

exports.authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) {
      return createUnauthorizedResponse(res);
    }

    if (allowedRoles.length === 0 || allowedRoles.includes(req.user.role)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "You do not have permission to perform this action",
    });
  };

exports.generateToken = function generateToken(user, options = {}) {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    status: user.status,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: options.expiresIn || "7d" });
};

