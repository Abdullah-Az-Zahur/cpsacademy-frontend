import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ClassModel, ModuleModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";
import { getYoutubeVideoId } from "@/utils/youtube";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requireRole(["developer", "admin"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid class id" }, { status: 400 });
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    if (typeof body.title === "string" && !body.title.trim()) {
      return NextResponse.json({ error: "Class title cannot be empty" }, { status: 400 });
    }
    if (typeof body.videoUrl === "string" && body.videoUrl.trim() && !getYoutubeVideoId(body.videoUrl.trim())) {
      return NextResponse.json({ error: "Enter a valid YouTube video URL" }, { status: 400 });
    }
    if (typeof body.isPublic !== "undefined" && typeof body.isPublic !== "boolean") {
      return NextResponse.json({ error: "isPublic must be true or false" }, { status: 400 });
    }
    if (
      typeof body.duration !== "undefined" &&
      (typeof body.duration !== "number" || !Number.isFinite(body.duration) || body.duration < 0 || body.duration > 1440)
    ) {
      return NextResponse.json({ error: "Duration must be between 0 and 1440 minutes" }, { status: 400 });
    }
    if (typeof body.recordAvailable !== "undefined" && typeof body.recordAvailable !== "boolean") {
      return NextResponse.json({ error: "recordAvailable must be true or false" }, { status: 400 });
    }
    if (typeof body.module === "string") {
      await connectToDatabase();
      if (!(await ModuleModel.exists({ _id: body.module }))) {
        return NextResponse.json({ error: "Module not found" }, { status: 404 });
      }
    }
    const updates = Object.fromEntries(
      ["title", "videoUrl", "duration", "recordAvailable", "isPublic", "resources", "module"]
        .filter((key) => key in body)
        .map((key) => [key, body[key]])
    );
    await connectToDatabase();
    const classRecord = await ClassModel.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    if (!classRecord) return NextResponse.json({ error: "Class not found" }, { status: 404 });
    return NextResponse.json({ data: serialize(classRecord) });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const auth = await requireRole(["developer", "admin"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid class id" }, { status: 400 });
    await connectToDatabase();
    const classRecord = await ClassModel.findByIdAndDelete(id);
    if (!classRecord) return NextResponse.json({ error: "Class not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

