import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config();

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export const cloudinaryUploadDataUrl = async (dataUrl, fileName) => {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured");
  }

  const response = await cloudinary.uploader.upload(dataUrl, {
    resource_type: "auto",
    folder: process.env.CLOUDINARY_FOLDER,
    public_id: fileName ? fileName.replace(/[^a-zA-Z0-9.-]/g, "_") : undefined,
    overwrite: false,
  });

  return response.secure_url;
};
