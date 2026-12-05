import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import User from "@/lib/db/models/User";
import { getAuth } from "@/lib/auth/guard";
import {
  canExposeDevLinks,
  sendVerificationEmail,
} from "@/lib/auth/emailTokens";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const auth = getAuth(request);
    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = await User.findById(auth.userId);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 }
      );
    }

    if (user.emailVerified) {
      return NextResponse.json(
        {
          success: true,
          verified: true,
          message: "Your email is already verified.",
        },
        { status: 200 }
      );
    }

    const result = await sendVerificationEmail(user);

    return NextResponse.json(
      {
        success: true,
        verified: false,
        delivered: result.delivered,
        devLink: canExposeDevLinks() ? result.link : undefined,
        message: result.delivered
          ? "Verification email sent. Check your inbox."
          : "Verification link generated. Add SMTP settings to deliver it by email.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Resend verification error:", error);
    return NextResponse.json(
      { success: false, message: "Could not send the verification email" },
      { status: 500 }
    );
  }
}
