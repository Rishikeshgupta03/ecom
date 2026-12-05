import mongoose from "mongoose";

/**
 * The connection attempt is cached on globalThis so hot reloads and parallel
 * requests share one promise instead of racing each other. Without this a
 * second request can reach a model query before the driver is ready and fail
 * with "Cannot call `countDocuments()` before initial connection is complete".
 */
declare global {
  // eslint-disable-next-line no-var
  var __stepxMongoPromise: Promise<typeof mongoose> | undefined;
}

function getUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Copy .env.example to .env and add your connection string."
    );
  }
  return uri;
}

function isConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function connectDB(): Promise<void> {
  if (isConnected()) return;

  if (!global.__stepxMongoPromise) {
    global.__stepxMongoPromise = mongoose.connect(getUri(), {
      serverSelectionTimeoutMS: 15000,
    });
  }

  try {
    await global.__stepxMongoPromise;
  } catch (error) {
    // Let the next request try again instead of caching the failure forever.
    global.__stepxMongoPromise = undefined;
    throw error;
  }

  if (!isConnected()) {
    global.__stepxMongoPromise = mongoose.connect(getUri(), {
      serverSelectionTimeoutMS: 15000,
    });
    await global.__stepxMongoPromise;
  }
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState === 0) return;

  try {
    await mongoose.disconnect();
    global.__stepxMongoPromise = undefined;
  } catch (error) {
    console.error("MongoDB disconnection error:", error);
    throw error;
  }
}
