import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { PostModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requireRole(["social_media_manager", "admin"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid post id" }, { status: 400 });
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    const updates: Record<string, unknown> = {};
    if (typeof body.title === "string") updates.title = body.title;
    if (Array.isArray(body.content)) updates.content = body.content;
    if (typeof body.imageUrl === "string") {
      updates.media = body.imageUrl.trim() ? { url: body.imageUrl.trim() } : null;
    }
    await connectToDatabase();
    const post = await PostModel.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
    return NextResponse.json({ data: serialize(post) });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const auth = await requireRole(["social_media_manager", "admin"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid post id" }, { status: 400 });
    await connectToDatabase();
    const post = await PostModel.findByIdAndDelete(id);
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

