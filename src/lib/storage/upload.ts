import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { isSupabaseConfigured, isVercel } from "@/lib/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_SIGNATURES: Array<{
  mime: string;
  ext: string;
  matches: (buf: Buffer) => boolean;
}> = [
  {
    mime: "image/png",
    ext: "png",
    matches: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47,
  },
  {
    mime: "image/jpeg",
    ext: "jpg",
    matches: (b) =>
      b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: "image/webp",
    ext: "webp",
    matches: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString("ascii") === "RIFF" &&
      b.subarray(8, 12).toString("ascii") === "WEBP",
  },
];

export async function saveValidatedImageUpload(
  file: File,
  userId: string,
  folder: "icons" | "screenshots" | "avatars"
): Promise<{ url: string } | { error: string }> {
  if (!file || file.size === 0) {
    return { error: "No file provided." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { error: "Image exceeds the 5 MB size limit." };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const detected = ALLOWED_SIGNATURES.find((sig) => sig.matches(buffer));
  if (!detected) {
    return {
      error: "Only valid PNG, JPEG, or WebP images are accepted.",
    };
  }

  const filename = `${crypto.randomUUID()}.${detected.ext}`;

  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = createSupabaseAdminClient();
    const objectPath = `${userId}/${folder}/${filename}`;
    const { error } = await admin.storage
      .from("app-assets")
      .upload(objectPath, buffer, {
        contentType: detected.mime,
        upsert: false,
      });

    if (error) {
      return { error: `Upload failed: ${error.message}` };
    }
    const { data } = admin.storage.from("app-assets").getPublicUrl(objectPath);
    return { url: data.publicUrl };
  }

  if (isVercel()) {
    return { error: "Image uploads are not available in this demo yet." };
  }

  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  const uploadDir = path.join(
    process.cwd(),
    "public",
    "uploads",
    safeUser,
    folder
  );
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, filename), buffer);

  return { url: `/uploads/${safeUser}/${folder}/${filename}` };
}
