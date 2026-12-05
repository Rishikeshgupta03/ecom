import jwt from "jsonwebtoken";
import { IUser } from "../db/models/User";

export interface DecodedToken {
  userId: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

const DEV_FALLBACK_SECRET = "stepx-local-dev-only-change-me";
const MIN_SECRET_LENGTH = 32;

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();

  // A missing or weak secret in production would silently sign tokens with a
  // public string, so fail loudly instead of shipping an insecure build.
  if (process.env.NODE_ENV === "production") {
    if (!secret) {
      throw new Error(
        "JWT_SECRET is not set. Add a random secret of at least 32 characters before running in production."
      );
    }

    if (secret === DEV_FALLBACK_SECRET || secret.length < MIN_SECRET_LENGTH) {
      throw new Error(
        `JWT_SECRET is too weak. Use a random value of at least ${MIN_SECRET_LENGTH} characters (npm run gen:secret).`
      );
    }

    return secret;
  }

  return secret || DEV_FALLBACK_SECRET;
}

export function generateToken(user: IUser): string {
  const token = jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
  return token;
}

export function verifyToken(token: string): DecodedToken | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as DecodedToken;
    return decoded;
  } catch (error) {
    console.error("Token verification error:", error);
    return null;
  }
}

export function extractTokenFromHeader(
  authHeader: string | null
): string | null {
  if (!authHeader) return null;
  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") return null;
  return parts[1];
}
