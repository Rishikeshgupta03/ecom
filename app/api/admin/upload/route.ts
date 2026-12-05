import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { isAdminRequest } from "@/lib/auth/guard";

// Sharp/file-system work needs the Node.js runtime, not Edge.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const EXTENSION_FALLBACK: Record<string, string> = {
  jpg: "jpg",
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  gif: "gif",
};

function resolveExtension(file: File): string | null {
  const fromType = ALLOWED_TYPES[file.type?.toLowerCase()];
  if (fromType) return fromType;

  const fromName = file.name.split(".").pop()?.toLowerCase() || "";
  return EXTENSION_FALLBACK[fromName] || null;
}

export async function POST(request: NextRequest) {
  try {
    if (!isAdminRequest(request)) {
      return NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "No image file was uploaded" },
        { status: 400 }
      );
    }

    const extension = resolveExtension(file);
    if (!extension) {
      return NextResponse.json(
        {
          success: false,
          message: "Use a JPG, PNG, WebP or GIF image",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, message: "Image must be 5 MB or smaller" },
        { status: 413 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });

    const fileName = `${Date.now()}-${crypto
      .randomBytes(6)
      .toString("hex")}.${extension}`;

    await writeFile(
      path.join(uploadsDir, fileName),
      Buffer.from(await file.arrayBuffer())
    );

    return NextResponse.json(
      {
        success: true,
        message: "Image uploaded",
        data: { url: `/uploads/${fileName}` },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Image upload error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to upload image" },
      { status: 500 }
    );
  }
}
