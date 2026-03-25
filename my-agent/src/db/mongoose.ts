import mongoose from 'mongoose';

let connectPromise: Promise<typeof mongoose> | null = null;

/**
 * Single shared connection for the agent worker process.
 */
export async function connectMongo(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Add it to .env.local to persist unknown questions to MongoDB.',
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
