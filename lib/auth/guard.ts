import { NextRequest } from "next/server";
import { verifyToken, extractTokenFromHeader, DecodedToken } from "./token";

/**
 * Reads the Bearer token from a request and returns the decoded payload.
 * Returns null when the token is missing or invalid.
 */
export function getAuth(request: NextRequest): DecodedToken | null {
  const token = extractTokenFromHeader(request.headers.get("authorization"));
  if (!token) return null;
  return verifyToken(token);
}

export function isAdminRequest(request: NextRequest): boolean {
  const auth = getAuth(request);
  return auth?.role === "admin";
}
