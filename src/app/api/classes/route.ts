import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ClassModel, ModuleModel } from "@/lib/models";
import { errorResponse, getCurrentUser, readJsonObject, requireRole, serialize } from "@/lib/api-auth";
import { getYoutubeVideoId } from "@/utils/youtube";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const hasFullAccess =
      user && ["student", "developer", "admin"].includes(user.role);
    await connectToDatabase();
    const query = hasFullAccess ? {} : { isPublic: true };
    const classes = await ClassModel.find(query)
      .populate({ path: "module", populate: { path: "course" } })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    const lockedCount = hasFullAccess
      ? 0
      : await ClassModel.countDocuments({ isPublic: { $ne: true } });
    return NextResponse.json({ data: serialize(classes), lockedCount });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["developer", "admin"]);
  if (auth.response) return auth.response;
  try {
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    if (typeof body.title !== "string" || !body.title.trim() || typeof body.module !== "string") {
      return NextResponse.json({ error: "title and module id are required" }, { status: 400 });
    }
    const videoUrl = typeof body.videoUrl === "string" ? body.videoUrl.trim() : "";
    if (videoUrl && !getYoutubeVideoId(videoUrl)) {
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
    await connectToDatabase();
    if (!(await ModuleModel.exists({ _id: body.module }))) {
      return NextResponse.json({ error: "Module not found" }, { status: 404 });
    }
    const classRecord = await ClassModel.create({
      title: body.title.trim(),
      videoUrl,
      duration: body.duration,
      recordAvailable: body.recordAvailable,
      isPublic: body.isPublic === true,
      resources: body.resources,
      module: body.module,
    });
    return NextResponse.json({ data: serialize(classRecord.toObject()) }, { status: 201 });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

