import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/utils/rateLimit";
import { z } from "zod";

const bodySchema = z.object({
  pincode: z.string().regex(/^[1-9]\d{5}$/),
});

/**
 * Delivery estimate by pincode zone. This is a deterministic estimate, not a
 * live courier lookup: plug in your courier's serviceability API here when the
 * client's shipping account is ready.
 */
function estimateFor(pincode: string): { days: string; zone: string } {
  const first = pincode[0];

  if (["1", "2", "4", "5", "6", "7", "8"].includes(first)) {
    return { days: "3-5", zone: "Metro / major city" };
  }
  if (first === "3") return { days: "4-6", zone: "West India" };
  return { days: "5-7", zone: "North-East / remote" };
}

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(request, {
    scope: "pincode-check",
    limit: 30,
    windowMs: 60_000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, message: "Please wait a moment and try again" },
      { status: 429 }
    );
  }

  try {
    const { pincode } = bodySchema.parse(await request.json());
    const estimate = estimateFor(pincode);

    return NextResponse.json({
      success: true,
      data: {
        pincode,
        serviceable: true,
        codAvailable: true,
        estimatedDays: estimate.days,
        zone: estimate.zone,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Enter a valid 6-digit pincode" },
      { status: 400 }
    );
  }
}
