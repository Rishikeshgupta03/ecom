import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import User from "@/lib/db/models/User";
import { generateToken } from "@/lib/auth/token";
import { sendVerificationEmail } from "@/lib/auth/emailTokens";
import { validateEmail } from "@/lib/utils/validators";
import { checkRateLimit, rateLimitMessage } from "@/lib/utils/rateLimit";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(request: NextRequest) {
  try {
    const limit = checkRateLimit(request, {
      scope: "register",
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, message: rateLimitMessage(limit.retryAfterSeconds) },
        { status: 429 }
      );
    }

    await connectDB();

    const body = await request.json();
    const validatedData = registerSchema.parse(body);

    const existingUser = await User.findOne({ email: validatedData.email });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "User already exists" },
        { status: 400 }
      );
    }

    const user = new User({
      name: validatedData.name,
      email: validatedData.email,
      password: validatedData.password,
      role: "user",
    });

    await user.save();

    // A failed email must never block sign-up; the customer can resend the
    // verification link from the dashboard.
    try {
      await sendVerificationEmail(user);
    } catch (mailError) {
      console.error("Verification email error:", mailError);
    }

    const token = generateToken(user);

    return NextResponse.json(
      {
        success: true,
        message: "User registered successfully",
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          emailVerified: user.emailVerified,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Registration failed" },
      { status: 500 }
    );
  }
}
