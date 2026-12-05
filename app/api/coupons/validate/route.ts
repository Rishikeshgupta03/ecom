import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import { validateCoupon } from "@/lib/utils/coupon";
import { z } from "zod";

const schema = z.object({
  code: z.string().min(1),
  subtotal: z.number().min(0),
});

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { code, subtotal } = schema.parse(await request.json());
    const result = await validateCoupon(code, subtotal);

    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch (error) {
    console.error("Coupon validation error:", error);
    return NextResponse.json(
      { valid: false, message: "Could not check this coupon", discount: 0 },
      { status: 400 }
    );
  }
}
