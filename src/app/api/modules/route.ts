import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ClassModel, CourseModel, ModuleModel } from "@/lib/models";
import { errorResponse, getCurrentUser, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const hasFullAccess =
      user && ["student", "developer", "admin"].includes(user.role);
    await connectToDatabase();
    const modules = await ModuleModel.find()
      .populate("course")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    const data = await Promise.all(
      modules.map(async (moduleRecord) => {
        const classQuery = hasFullAccess
          ? { module: moduleRecord._id }
          : { module: moduleRecord._id, isPublic: true };
        const classes = await ClassModel.find(classQuery).sort({ createdAt: -1 }).lean();
        return { ...serialize(moduleRecord), classes: serialize(classes) };
      })
    );
    const lockedCount = hasFullAccess
      ? 0
      : await ClassModel.countDocuments({ isPublic: { $ne: true } });
    return NextResponse.json({ data, lockedCount });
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
    if (typeof body.title !== "string" || !body.title.trim() || typeof body.course !== "string") {
      return NextResponse.json({ error: "title and course id are required" }, { status: 400 });
    }
    await connectToDatabase();
    if (!(await CourseModel.exists({ _id: body.course }))) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }
    const moduleRecord = await ModuleModel.create({
      title: body.title,
      description: body.description,
      course: body.course,
    });
    return NextResponse.json({ data: serialize(moduleRecord.toObject()) }, { status: 201 });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

