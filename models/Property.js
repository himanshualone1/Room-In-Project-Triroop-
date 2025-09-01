const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PropertyOwner",
    required: true,
  },
  houseName: String,
  roomType: String,
  monthlyRent: Number,
  address: String,
  amenities: String,
  genderPreference: String,
  contactPhone: String,
  contactEmail: String,
  roomStatus: String,
  roomImages: [String],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Property", propertySchema);
