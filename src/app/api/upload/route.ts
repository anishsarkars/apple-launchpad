import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { saveValidatedImageUpload } from "@/lib/storage/upload";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to upload images." }, { status: 401 });
  }

  const limited = await rateLimit(`upload:${user.id}`, 60, 3600);
  if (limited) return limited;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "screenshots");
    const folder =
      folderRaw === "icons" || folderRaw === "avatars" ? folderRaw : "screenshots";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const result = await saveValidatedImageUpload(file, user.id, folder);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ url: result.url }, { status: 201 });
  } catch (err) {
    console.error("[api/upload]", err);
    return NextResponse.json({ error: "Failed to upload image." }, { status: 500 });
  }
}
