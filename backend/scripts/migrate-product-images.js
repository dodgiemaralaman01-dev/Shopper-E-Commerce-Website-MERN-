require("dotenv").config();

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;

const applyChanges = process.argv.includes("--apply");
const uploadDirectory = path.resolve(__dirname, "..", "upload", "images");
const Product = mongoose.models.Product || mongoose.model(
  "Product",
  new mongoose.Schema({ id: Number, image: String }, { strict: false }),
);

const migrate = async () => {
  if (!process.env.MONGODB_URI || !process.env.CLOUDINARY_URL) {
    throw new Error("Set MONGODB_URI and CLOUDINARY_URL in backend/.env before running the migration.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const products = await Product.find({
    image: /^http:\/\/localhost:4000\/images\//,
  });

  if (products.length === 0) {
    console.log("No products have legacy localhost image URLs.");
    return;
  }

  const migrationItems = products.map((product) => {
    const fileName = decodeURIComponent(new URL(product.image).pathname.split("/").pop());
    const localPath = path.join(uploadDirectory, path.basename(fileName));
    if (!fs.existsSync(localPath)) {
      throw new Error(`Missing local image for product ${product.id}: ${path.basename(fileName)}`);
    }
    return { product, fileName, localPath };
  });

  if (!applyChanges) {
    console.log(`Dry run: ${migrationItems.length} product image(s) are ready to migrate.`);
    migrationItems.forEach(({ product, fileName }) => {
      console.log(`Product ${product.id}: ${fileName}`);
    });
    console.log("Run with --apply to upload images and update product URLs.");
    return;
  }

  for (const { product, fileName, localPath } of migrationItems) {
    const uploaded = await cloudinary.uploader.upload(localPath, {
      folder: "shopper/products",
      resource_type: "image",
    });
    product.image = uploaded.secure_url;
    await product.save();
    console.log(`Migrated image for product ${product.id}: ${fileName}`);
  }
};

migrate()
  .catch((error) => {
    console.error("Product image migration failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
