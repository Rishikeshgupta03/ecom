import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import Subscriber from "@/lib/db/models/Subscriber";
import { z } from "zod";

const schema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { email } = schema.parse(await request.json());
    const normalized = email.toLowerCase().trim();
    const existing = await Subscriber.findOne({ email: normalized });

    if (existing) {
      return NextResponse.json({
        success: true,
        message: "You are already subscribed to STEPX updates.",
      });
    }

    await Subscriber.create({ email: normalized });

    return NextResponse.json(
      {
        success: true,
        message: "Thanks for subscribing! Watch your inbox for offers.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Newsletter error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Subscription failed. Please try again." },
      { status: 500 }
    );
  }
}
