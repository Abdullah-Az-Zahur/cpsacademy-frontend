import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { PostModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

export async function GET() {
  try {
    await connectToDatabase();
    const posts = await PostModel.find().sort({ createdAt: -1 }).limit(100).lean();
    return NextResponse.json({ data: serialize(posts) });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["social_media_manager", "admin"]);
  if (auth.response) return auth.response;
  try {
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    if (typeof body.title !== "string" || !Array.isArray(body.content)) {
      return NextResponse.json({ error: "title and content are required" }, { status: 400 });
    }
    await connectToDatabase();
    const post = await PostModel.create({
      title: body.title,
      content: body.content,
      media:
        typeof body.imageUrl === "string" && body.imageUrl.trim()
          ? { url: body.imageUrl.trim() }
          : null,
      author: auth.user!.id,
    });
    return NextResponse.json({ data: serialize(post.toObject()) }, { status: 201 });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

