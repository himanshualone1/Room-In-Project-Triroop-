require("dotenv").config(); // ✅ Load env variables first
const jwt = require("jsonwebtoken");
const PropertyOwner = require("../models/PropertyOwner");

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      console.log("🔐 Token received:", token); // ✅ Should print token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log("✅ Decoded token:", decoded); // ✅ Should print { id: something }

      req.user = await PropertyOwner.findById(decoded.id).select("-password");

      if (!req.user) {
        return res.status(401).json({ message: "No user found for token" });
      }

      next();
    } catch (error) {
      console.error("❌ JWT error:", error.message);
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  } else {
    return res.status(401).json({ message: "Not authorized, no token" });
  }
};

module.exports = { protect };
