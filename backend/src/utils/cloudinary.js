import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDirectory = path.resolve(__dirname, "../../uploads");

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

const ensureUploadsDirectory = () => {
  if (!fs.existsSync(uploadsDirectory)) {
    fs.mkdirSync(uploadsDirectory, { recursive: true });
  }
};

const sanitizeFileName = (fileName = "attachment") =>
  fileName.replace(/[^a-zA-Z0-9._-]/g, "_");

export const saveDataUrlLocally = async (dataUrl, fileName, baseUrl) => {
  const matches = dataUrl?.match(/^data:(.+);base64,(.+)$/);

  if (!matches || matches.length !== 3) {
    throw new Error("Invalid attachment payload");
  }

  const mimeType = matches[1];
  const base64Data = matches[2];
  const extension = mimeType.split("/")[1] || "bin";
  const normalizedFileName = sanitizeFileName(fileName);
  const fileHasExtension = normalizedFileName.includes(".");
  const finalFileName = fileHasExtension
    ? normalizedFileName
    : `${normalizedFileName}.${extension}`;

  ensureUploadsDirectory();

  const absoluteFilePath = path.join(uploadsDirectory, finalFileName);
  fs.writeFileSync(absoluteFilePath, Buffer.from(base64Data, "base64"));

  const normalizedBaseUrl = (baseUrl || "").replace(/\/$/, "");
  return `${normalizedBaseUrl}/uploads/${encodeURIComponent(finalFileName)}`;
};

export const uploadDataUrl = async (dataUrl, fileName, baseUrl) => {
  if (isCloudinaryConfigured()) {
    const response = await cloudinary.uploader.upload(dataUrl, {
      resource_type: "auto",
      folder: process.env.CLOUDINARY_FOLDER,
      public_id: fileName
        ? sanitizeFileName(fileName).replace(/\.[^.]+$/, "")
        : undefined,
      overwrite: false,
    });

    return response.secure_url;
  }

  return saveDataUrlLocally(dataUrl, fileName, baseUrl);
};
