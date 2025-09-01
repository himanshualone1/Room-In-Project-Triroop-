const express = require("express");
const router = express.Router();
const upload = require("../middlewares/uploadMiddleware");

const { protect } = require("../middlewares/propertyOwnerAuth"); // ✅ Correct

const {
  registerProperty,
  getMyProperties,
  updateProperty,
  deleteProperty,
  getPropertyDetails,
} = require("../controllers/propertyController");

// ✅ POST: Register property (Protected route)
router.post(
  "/register-property",
  protect,
  upload.fields([{ name: "roomImages", maxCount: 5 }]),
  registerProperty
);

// ✅ GET: Rooms registered by logged-in owner (Protected)
router.get("/my-rooms", protect, getMyProperties);

// ✅ GET: Fetch specific room details (Public)
router.get("/room/:id", getPropertyDetails);

// ✅ PUT: Update room details (Protected)
router.put("/update-room/:id", protect, updateProperty);

// ✅ DELETE: Delete room (Protected)
router.delete("/delete-room/:id", protect, deleteProperty);

module.exports = router;
