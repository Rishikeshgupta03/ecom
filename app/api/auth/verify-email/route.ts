import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/connection";
import User from "@/lib/db/models/User";
import { hashToken } from "@/lib/auth/emailTokens";

const verifySchema = z.object({
  token: z.string().min(32, "Verification link is invalid"),
});

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { token } = verifySchema.parse(await request.json());

    const user = await User.findOne({
      emailVerificationToken: hashToken(token),
      emailVerificationExpires: { $gt: new Date() },
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This verification link is invalid or has expired. Request a new email from your dashboard.",
        },
        { status: 400 }
      );
    }

    user.emailVerified = true;
    await user.save();

    await User.updateOne(
      { _id: user._id },
      { $unset: { emailVerificationToken: 1, emailVerificationExpires: 1 } }
    );

    return NextResponse.json(
      { success: true, message: "Email verified. Thank you!" },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Verification link is invalid" },
        { status: 400 }
      );
    }

    console.error("Verify email error:", error);
    return NextResponse.json(
      { success: false, message: "Could not verify the email" },
      { status: 500 }
    );
  }
}
