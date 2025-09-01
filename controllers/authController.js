const { v4: uuidv4 } = require("uuid");
const PropertyOwner = require("../models/PropertyOwner");
const bucket = require("../firebase");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;

// Upload to Firebase Storage with download token for signed URL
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

// Register Property Owner
exports.registerPropertyOwner = async (req, res) => {
  try {
    const { name, email, phone, password, aadhaarNumber, profession, gender } =
      req.body;

    const termsAccepted = req.body.termsAccepted?.trim() === "true";

    const aadhaarPhoto = req.files["aadhaarPhotoUrl"]?.[0];
    const selfie = req.files["selfieUrl"]?.[0];
    const lightBill = req.files["lightBillUrl"]?.[0];

    if (!aadhaarPhoto || !selfie || !lightBill) {
      return res
        .status(400)
        .json({ error: "All three image files are required." });
    }

    const aadhaarPhotoUrl = await uploadToFirebase(
      aadhaarPhoto,
      `aadhaarPhotos/${Date.now()}-${aadhaarPhoto.originalname}`
    );
    const selfieUrl = await uploadToFirebase(
      selfie,
      `selfies/${Date.now()}-${selfie.originalname}`
    );
    const lightBillUrl = await uploadToFirebase(
      lightBill,
      `lightBills/${Date.now()}-${lightBill.originalname}`
    );

    const newOwner = new PropertyOwner({
      name,
      email,
      phone,
      password,
      aadhaarNumber,
      aadhaarPhotoUrl,
      selfieUrl,
      lightBillUrl,
      profession,
      gender,
      termsAccepted,
    });

    await newOwner.save();
    res.status(201).json({ message: "Signup successful", owner: newOwner });
  } catch (err) {
    console.error("Registration Error:", err);
    res.status(500).json({ error: "Registration failed" });
  }
};

// Login Property Owner (with JWT)
exports.loginPropertyOwner = async (req, res) => {
  try {
    const { email, password } = req.body;

    const owner = await PropertyOwner.findOne({ email });
    if (!owner) {
      return res.status(404).json({ error: "User not found" });
    }

    if (owner.password !== password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: owner._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(200).json({
      message: "Login successful",
      token,
      owner: {
        _id: owner._id,
        name: owner.name,
        email: owner.email,
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ error: "Login failed" });
  }
};

// Get Property Owner Profile (via JWT token)
exports.getOwnerProfile = async (req, res) => {
  try {
    const ownerId = req.user?.id;

    if (!ownerId) {
      return res
        .status(400)
        .json({ error: "Unauthorized: Missing user ID from token" });
    }

    const owner = await PropertyOwner.findById(ownerId).select(
      "-password -__v"
    );
    if (!owner) {
      return res.status(404).json({ error: "Property owner not found" });
    }

    res.status(200).json({ owner });
  } catch (err) {
    console.error("Profile Fetch Error:", err);
    res.status(500).json({ error: "Failed to fetch profile" });
  }
};
