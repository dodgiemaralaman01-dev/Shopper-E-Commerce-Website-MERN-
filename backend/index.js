require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cloudinary = require("cloudinary").v2;

const app = express();
const port = process.env.PORT || 4000;
const jwtSecret = process.env.JWT_SECRET;
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin is not allowed by CORS"));
  },
}));
app.use(express.json({ limit: "1mb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, errors: "Too many attempts. Please try again later." },
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    const acceptedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!acceptedTypes.includes(file.mimetype)) {
      return callback(new Error("Upload a JPG, PNG, WEBP, or GIF image."));
    }
    return callback(null, true);
  },
});

const Product = mongoose.models.Product || mongoose.model("Product", {
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  image: { type: String, required: true },
  category: { type: String, required: true, enum: ["women", "men", "kid"] },
  new_price: { type: Number, required: true },
  old_price: { type: Number, required: true },
  date: { type: Date, default: Date.now },
  available: { type: Boolean, default: true },
});

const Users = mongoose.models.Users || mongoose.model("Users", {
  name: { type: String },
  email: { type: String, unique: true },
  password: { type: String },
  cartData: { type: Object },
  date: { type: Date, default: Date.now },
});

const signToken = (payload) => jwt.sign(payload, jwtSecret, { expiresIn: "7d" });

const readBearerToken = (req) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
};

const requireAdmin = (req, res, next) => {
  const token = readBearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, errors: "Admin authentication required." });
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    if (payload.role !== "admin") {
      return res.status(403).json({ success: false, errors: "Admin access required." });
    }
    req.admin = true;
    return next();
  } catch {
    return res.status(401).json({ success: false, errors: "Admin session is invalid or expired." });
  }
};

const requireUser = (req, res, next) => {
  const token = readBearerToken(req);
  if (!token) {
    return res.status(401).json({ errors: "Please authenticate using a valid token." });
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    if (payload.role !== "user" || !payload.user?.id) {
      return res.status(401).json({ errors: "Please authenticate using a valid token." });
    }
    req.user = payload.user;
    return next();
  } catch {
    return res.status(401).json({ errors: "Please authenticate using a valid token." });
  }
};

const isValidPassword = (password) =>
  typeof password === "string" &&
  password.length >= 8 &&
  Buffer.byteLength(password, "utf8") <= 72;

const isBcryptHash = (value) => /^\$2[aby]\$\d{2}\$/.test(value || "");

const safeEqual = (leftValue, rightValue) => {
  const left = Buffer.from(leftValue);
  const right = Buffer.from(rightValue);
  return left.length > 0 && left.length === right.length && crypto.timingSafeEqual(left, right);
};

app.get("/", (req, res) => {
  res.send("Express App is Running");
});

app.get("/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  return res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "ok" : "database_disconnected",
  });
});

app.post("/admin/login", authLimiter, (req, res) => {
  const { email, password } = req.body || {};
  const configuredEmail = process.env.ADMIN_EMAIL || "";
  const configuredPassword = process.env.ADMIN_PASSWORD || "";

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.trim().toLowerCase() !== configuredEmail.trim().toLowerCase() ||
    !safeEqual(password, configuredPassword)
  ) {
    return res.status(401).json({ success: false, errors: "Invalid email or password." });
  }

  res.set("Cache-Control", "no-store");
  return res.json({ success: true, token: signToken({ role: "admin" }) });
});

app.post("/upload", requireAdmin, imageUpload.single("product"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, errors: "Choose an image to upload." });
  }

  const image = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "shopper/products", resource_type: "image" },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve(result);
      },
    );
    stream.end(req.file.buffer);
  });

  return res.json({ success: true, image_url: image.secure_url });
});

app.post("/addproduct", requireAdmin, async (req, res) => {
  const { name, image, category } = req.body || {};
  const oldPrice = Number(req.body?.old_price);
  const newPrice = Number(req.body?.new_price);

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof image !== "string" ||
    !image.trim() ||
    !["women", "men", "kid"].includes(category) ||
    !Number.isFinite(oldPrice) ||
    !Number.isFinite(newPrice) ||
    oldPrice < 0 ||
    newPrice < 0
  ) {
    return res.status(400).json({ success: false, errors: "Enter valid product details." });
  }

  const lastProduct = await Product.findOne().sort({ id: -1 });
  const product = await Product.create({
    id: (lastProduct?.id || 0) + 1,
    name: name.trim(),
    image: image.trim(),
    category,
    old_price: oldPrice,
    new_price: newPrice,
  });

  return res.json({ success: true, name: product.name });
});

app.post("/removeproduct", requireAdmin, async (req, res) => {
  const id = Number(req.body?.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, errors: "A valid product ID is required." });
  }

  const product = await Product.findOneAndDelete({ id });
  if (!product) {
    return res.status(404).json({ success: false, errors: "Product not found." });
  }
  return res.json({ success: true });
});

app.get("/allproducts", async (req, res) => {
  const products = await Product.find({});
  return res.json(products);
});

app.post("/signup", authLimiter, async (req, res) => {
  const { username, email, password } = req.body || {};
  if (
    typeof username !== "string" ||
    !username.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    !isValidPassword(password)
  ) {
    return res.status(400).json({
      success: false,
      errors: "Enter your name and email, and use a password of at least 8 characters.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await Users.findOne({ email: normalizedEmail })) {
    return res.status(409).json({
      success: false,
      errors: "An account already exists with that email address.",
    });
  }

  const cartData = {};
  for (let index = 0; index <= 300; index += 1) {
    cartData[index] = 0;
  }

  const user = await Users.create({
    name: username.trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 12),
    cartData,
  });

  return res.json({
    success: true,
    token: signToken({ user: { id: user.id }, role: "user" }),
  });
});

app.post("/login", authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ success: false, errors: "Enter your email and password." });
  }

  const user = await Users.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    return res.status(401).json({ success: false, errors: "Invalid email or password." });
  }

  const storedPasswordIsHashed = isBcryptHash(user.password);
  const passwordMatches = storedPasswordIsHashed
    ? await bcrypt.compare(password, user.password)
    : password === user.password;

  if (!passwordMatches) {
    return res.status(401).json({ success: false, errors: "Invalid email or password." });
  }

  if (!storedPasswordIsHashed) {
    user.password = await bcrypt.hash(password, 12);
    await user.save();
  }

  return res.json({
    success: true,
    token: signToken({ user: { id: user.id }, role: "user" }),
  });
});

app.get("/newcollections", async (req, res) => {
  const products = await Product.find({});
  return res.json(products.slice(1).slice(-8));
});

app.get("/popularinwomen", async (req, res) => {
  const products = await Product.find({ category: "women" });
  return res.json(products.slice(0, 4));
});

app.post("/addtocart", requireUser, async (req, res) => {
  const itemId = String(req.body?.itemId);
  const user = await Users.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ errors: "User not found." });
  }

  user.cartData = user.cartData || {};
  user.cartData[itemId] = (Number(user.cartData[itemId]) || 0) + 1;
  await user.save();
  return res.json({ success: true });
});

app.post("/removefromcart", requireUser, async (req, res) => {
  const itemId = String(req.body?.itemId);
  const user = await Users.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ errors: "User not found." });
  }

  user.cartData = user.cartData || {};
  user.cartData[itemId] = Math.max(0, (Number(user.cartData[itemId]) || 0) - 1);
  await user.save();
  return res.json({ success: true });
});

app.post("/getcart", requireUser, async (req, res) => {
  const user = await Users.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ errors: "User not found." });
  }
  return res.json(user.cartData || {});
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ success: false, errors: "Images must be 5 MB or smaller." });
  }

  if (error.message === "Origin is not allowed by CORS") {
    return res.status(403).json({ success: false, errors: error.message });
  }
  if (error.message.startsWith("Upload a ")) {
    return res.status(400).json({ success: false, errors: error.message });
  }
  if (error.status === 400) {
    return res.status(400).json({ success: false, errors: "Invalid request." });
  }

  console.error("API request failed:", error.message);
  return res.status(500).json({ success: false, errors: "Internal server error." });
});

const startServer = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required.");
  }
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters.");
  }
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 16) {
    throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 16 characters.");
  }
  if (!process.env.CLOUDINARY_URL) {
    throw new Error("CLOUDINARY_URL is required for persistent product images.");
  }
  if (process.env.NODE_ENV === "production" && !process.env.ALLOWED_ORIGINS) {
    throw new Error("ALLOWED_ORIGINS is required in production.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  return app.listen(port, () => {
    console.log(`Server running on port ${port}.`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    const databaseUri = process.env.MONGODB_URI;
    const safeMessage = databaseUri
      ? String(error.message).replace(databaseUri, "[configured MongoDB URI]")
      : error.message;
    console.error("API startup failed:", safeMessage);
    process.exit(1);
  });
}

module.exports = app;
