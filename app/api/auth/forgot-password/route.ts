import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/connection";
import User from "@/lib/db/models/User";
import {
  canExposeDevLinks,
  sendPasswordResetEmail,
} from "@/lib/auth/emailTokens";
import { checkRateLimit, rateLimitMessage } from "@/lib/utils/rateLimit";

const forgotSchema = z.object({
  email: z.string().email("Invalid email format"),
});

// Same answer for known and unknown emails so the endpoint cannot be used to
// check which addresses have an account.
const GENERIC_MESSAGE =
  "If an account exists for that email, a password reset link has been sent.";

export async function POST(request: NextRequest) {
  try {
    const limit = checkRateLimit(request, {
      scope: "forgot-password",
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, message: rateLimitMessage(limit.retryAfterSeconds) },
        { status: 429 }
      );
    }

    await connectDB();

    const { email } = forgotSchema.parse(await request.json());
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    let delivered = false;

    if (user) {
      const result = await sendPasswordResetEmail(user);
      delivered = result.delivered;

      return NextResponse.json(
        {
          success: true,
          message: GENERIC_MESSAGE,
          delivered,
          devLink: canExposeDevLinks() ? result.link : undefined,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { success: true, message: GENERIC_MESSAGE, delivered },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Enter a valid email address" },
        { status: 400 }
      );
    }

    console.error("Forgot password error:", error);
    return NextResponse.json(
      { success: false, message: "Could not process the request" },
      { status: 500 }
    );
  }
}
