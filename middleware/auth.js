// middleware/authMiddleware.js

import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protectRoute = async (req, res, next) => {
  try {
    console.log("🔐 Incoming protected route request...");

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.warn("❌ No Bearer token found");
      return res
        .status(401)
        .json({
          success: false,
          message: "Unauthorized access. No token provided.",
        });
    }

    const token = authHeader.split(" ")[1];

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log("✅ Token verified:", decoded);
    } catch (err) {
      console.error("❌ JWT verification failed:", err.message);
      return res
        .status(401)
        .json({ success: false, message: "Invalid or expired token." });
    }

    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      console.warn("❌ User not found with ID:", decoded.userId);
      return res
        .status(401)
        .json({ success: false, message: "User not found." });
    }

    req.user = user;
    console.log("👤 Authenticated user:", user.name || user.email);

    next();
  } catch (err) {
    console.error("❌ Unexpected error in auth middleware:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server Error in authentication." });
  }
};
