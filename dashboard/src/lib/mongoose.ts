import mongoose from "mongoose";

let connectPromise: Promise<typeof mongoose> | null = null;

export async function connectMongo(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to dashboard/.env.local to use the dashboard.",
    );
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectPromise) {
    const dbName = process.env.MONGODB_DB_NAME?.trim();
    connectPromise = mongoose.connect(uri, dbName ? { dbName } : {});
  }

  await connectPromise;
}
