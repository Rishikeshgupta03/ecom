import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/connection";
import User from "@/lib/db/models/User";
import { hashToken } from "@/lib/auth/emailTokens";
import { checkRateLimit, rateLimitMessage } from "@/lib/utils/rateLimit";

const resetSchema = z.object({
  token: z.string().min(32, "Reset link is invalid"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(72, "Password is too long"),
});

export async function POST(request: NextRequest) {
  try {
    const limit = checkRateLimit(request, {
      scope: "reset-password",
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, message: rateLimitMessage(limit.retryAfterSeconds) },
        { status: 429 }
      );
    }

    await connectDB();

    const { token, password } = resetSchema.parse(await request.json());

    const user = await User.findOne({
      resetPasswordToken: hashToken(token),
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "This reset link is invalid or has expired. Request a new one.",
        },
        { status: 400 }
      );
    }

    // Assigning the new password lets the model hash it on save.
    user.password = password;
    await user.save();

    await User.updateOne(
      { _id: user._id },
      { $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 } }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Password updated. You can sign in with your new password.",
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: error.errors[0]?.message || "Invalid details",
        },
        { status: 400 }
      );
    }

    console.error("Reset password error:", error);
    return NextResponse.json(
      { success: false, message: "Could not reset the password" },
      { status: 500 }
    );
  }
}
