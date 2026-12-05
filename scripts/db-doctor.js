/* eslint-disable no-console */
/**
 * Repairs a database that was created by an older version of STEPX.
 *
 * Usage: npm run db:doctor
 *
 * Symptoms it fixes:
 *   - `E11000 duplicate key ... users index: phoneNumber_1 dup key { phoneNumber: null }`
 *     Old builds had a unique `phoneNumber` field. That index still exists in the
 *     database and rejects every new user, because all of them have no phone.
 *   - `Illegal arguments: string, undefined` on login and `password: Path password
 *     is required` on forgot-password: user documents left behind without a
 *     password by an older schema.
 *
 * Nothing else is touched: products, orders, coupons and valid users stay as they are.
 */

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

// Next.js loads .env automatically, plain node does not.
function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

// Fields the current User schema actually has. Any unique index on another
// field is a leftover from an older schema.
const USER_FIELDS = new Set([
  "name",
  "email",
  "password",
  "role",
  "emailVerified",
  "emailVerificationToken",
  "emailVerificationExpires",
  "resetPasswordToken",
  "resetPasswordExpires",
  "wishlist",
  "addresses",
  "createdAt",
  "updatedAt",
]);

const BCRYPT_HASH = /^\$2[aby]\$/;

async function main() {
  loadEnv();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error(
      "\n✗ MONGODB_URI is not set.\n  Copy .env.example to .env and add your connection string.\n"
    );
    process.exitCode = 1;
    return;
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;
  console.log(`Connected. Database: "${db.databaseName}"`);

  if (db.databaseName === "test") {
    console.log(
      '\n! Your connection string has no database name, so MongoDB is using "test".\n' +
        "  Add /stepx to MONGODB_URI (…mongodb.net/stepx) for a clean, dedicated database.\n"
    );
  }

  const users = db.collection("users");

  // --- 1. Drop legacy unique indexes -------------------------------------
  let indexes = [];
  try {
    indexes = await users.indexes();
  } catch {
    indexes = [];
  }

  let dropped = 0;
  for (const index of indexes) {
    if (index.name === "_id_") continue;

    const keys = Object.keys(index.key || {});
    const isLegacy = keys.some(
      (key) => key !== "_id" && !USER_FIELDS.has(key)
    );

    if (!isLegacy) continue;

    try {
      await users.dropIndex(index.name);
      console.log(`✓ Dropped legacy index "${index.name}" (${keys.join(", ")})`);
      dropped += 1;
    } catch (error) {
      console.log(`! Could not drop index "${index.name}": ${error.message}`);
    }
  }
  if (dropped === 0) console.log("✓ No legacy indexes found");

  // --- 2. Make sure the email index is unique ----------------------------
  indexes = await users.indexes().catch(() => []);
  const emailIndex = indexes.find((index) => index.name === "email_1");
  if (!emailIndex) {
    await users.createIndex({ email: 1 }, { unique: true });
    console.log("✓ Created unique index on email");
  } else if (!emailIndex.unique) {
    await users.dropIndex("email_1");
    await users.createIndex({ email: 1 }, { unique: true });
    console.log("✓ Recreated email index as unique");
  }

  // --- 3. Remove user records that can never sign in ---------------------
  const allUsers = await users
    .find({}, { projection: { email: 1, password: 1 } })
    .toArray();

  const brokenIds = allUsers
    .filter(
      (user) =>
        typeof user.password !== "string" || !BCRYPT_HASH.test(user.password)
    )
    .map((user) => user._id);

  if (brokenIds.length > 0) {
    const emails = allUsers
      .filter((user) => brokenIds.includes(user._id))
      .map((user) => user.email || "(no email)")
      .join(", ");

    await users.deleteMany({ _id: { $in: brokenIds } });
    console.log(
      `✓ Removed ${brokenIds.length} unusable user record(s) without a hashed password: ${emails}`
    );
  } else {
    console.log("✓ All user records have a valid password hash");
  }

  // --- 4. Rebuild the product index the app relies on --------------------
  const products = db.collection("products");
  try {
    await products.createIndex({ slug: 1 }, { unique: true });
    console.log("✓ Ensured unique index on products.slug");
  } catch (error) {
    console.log(`! Could not index products.slug: ${error.message}`);
  }

  console.log(
    '\nDone. Now run "npm run seed" to create the demo products, admin and customer accounts.\n'
  );
}

main()
  .catch((error) => {
    console.error("\n✗ db:doctor failed:", error.message, "\n");
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
