const Property = require("../models/Property");
const bucket = require("../firebase");
const { v4: uuidv4 } = require("uuid");

// Firebase upload function
const uploadToFirebase = async (file, path) => {
  const uuid = uuidv4();
  const blob = bucket.file(path);

  const blobStream = blob.createWriteStream({
    metadata: {
      contentType: file.mimetype,
      metadata: {
        firebaseStorageDownloadTokens: uuid,
      },
    },
  });

  return new Promise((resolve, reject) => {
    blobStream.on("error", reject);
    blobStream.on("finish", async () => {
      const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${
        bucket.name
      }/o/${encodeURIComponent(path)}?alt=media&token=${uuid}`;
      resolve(downloadUrl);
    });
    blobStream.end(file.buffer);
  });
};

// ✅ Register Property
const registerProperty = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const {
      houseName,
      roomType,
      monthlyRent,
      address,
      amenities,
      genderPreference,
      contactPhone,
      contactEmail,
      roomStatus,
    } = req.body;

    if (!houseName || !roomType || !monthlyRent || !address) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const imageUrls = [];

    if (req.files?.roomImages) {
      for (const file of req.files.roomImages) {
        const url = await uploadToFirebase(
          file,
          `roomImages/${Date.now()}_${file.originalname}`
        );
        imageUrls.push(url);
      }
    }

    const newProperty = new Property({
      ownerId,
      houseName,
      roomType,
      monthlyRent,
      address,
      amenities,
      genderPreference,
      contactPhone,
      contactEmail,
      roomStatus,
      roomImages: imageUrls,
    });

    await newProperty.save();

    res.status(201).json({
      message: "Property registered successfully",
      property: newProperty,
    });
  } catch (err) {
    console.error("Property registration failed:", err);
    res.status(500).json({ error: "Failed to register property" });
  }
};

// ✅ Fetch Rooms Registered by Logged-in Owner
const getMyProperties = async (req, res) => {
  try {
    const ownerId = req.user._id || req.user.id;
    const properties = await Property.find({ ownerId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: properties.length,
      data: properties,
    });
  } catch (err) {
    console.error("Error fetching rooms:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Fetch Room Details by ID
const getPropertyDetails = async (req, res) => {
  try {
    const propertyId = req.params.id;

    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    res.status(200).json({
      success: true,
      property,
    });
  } catch (err) {
    console.error("Fetch Room Error:", err);
    res
      .status(500)
      .json({ message: "Server error while fetching room details" });
  }
};

// ✅ Update Property (Room Details)
const updateProperty = async (req, res) => {
  try {
    const propertyId = req.params.id;
    const userId = req.user._id || req.user.id;

    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    if (property.ownerId.toString() !== userId.toString()) {
      return res
        .status(403)
        .json({ message: "Unauthorized to update this property" });
    }

    const allowedUpdates = [
      "houseName",
      "roomType",
      "monthlyRent",
      "address",
      "amenities",
      "genderPreference",
      "contactPhone",
      "contactEmail",
      "roomStatus",
    ];

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        property[field] = req.body[field];
      }
    });

    await property.save();

    res.status(200).json({
      message: "Property updated successfully",
      property,
    });
  } catch (err) {
    console.error("Update Error:", err);
    res.status(500).json({ message: "Server error while updating property" });
  }
};

// ✅ Delete Property
const deleteProperty = async (req, res) => {
  try {
    const propertyId = req.params.id;
    const userId = req.user._id || req.user.id;

    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    if (property.ownerId.toString() !== userId.toString()) {
      return res
        .status(403)
        .json({ message: "Unauthorized to delete this property" });
    }

    await property.remove();

    res.status(200).json({ message: "Property deleted successfully" });
  } catch (err) {
    console.error("Delete Error:", err);
    res.status(500).json({ message: "Server error while deleting property" });
  }
};

// ✅ Export All
module.exports = {
  registerProperty,
  getMyProperties,
  updateProperty,
  deleteProperty,
  getPropertyDetails,
};
