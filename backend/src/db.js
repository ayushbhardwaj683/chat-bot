import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const getMongoUri = () =>
  process.env.MONGO_URI ||
  process.env.MONGO_URI_BACKUP ||
  process.env.MONGO_URL;

export const connectDB = async () => {
  const mongoUri = getMongoUri();

  if (!mongoUri) {
    throw new Error("Mongo connection string is missing");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
  });

  return mongoose.connection;
};
