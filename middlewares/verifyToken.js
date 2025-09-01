const jwt = require("jsonwebtoken");
const PropertyOwner = require("../models/PropertyOwner");
require("dotenv").config(); // ✅ Load env variables

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // ✅ Direct env

    const owner = await PropertyOwner.findById(decoded.id).select("-password");
    if (!owner) {
      return res.status(401).json({ error: "User not found" });
    }

    req.user = owner; // Full user (_id, name, email)

    next();
  } catch (err) {
    console.error("JWT Verify Error:", err.message);
    return res.status(401).json({ error: "Invalid or expired token." });
  }
};

module.exports = verifyToken;
