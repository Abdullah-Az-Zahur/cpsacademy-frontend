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
    const allClasses = await ClassModel.find({
      module: { $in: modules.map((moduleRecord) => moduleRecord._id) },
    })
      .sort({ createdAt: -1 })
      .lean();
    const classesByModule = new Map<
      string,
      { available: typeof allClasses; lockedClassCount: number }
    >();
    for (const classRecord of allClasses) {
      const moduleId = String(classRecord.module);
      const group = classesByModule.get(moduleId) ?? {
        available: [],
        lockedClassCount: 0,
      };
      if (hasFullAccess || classRecord.isPublic === true) {
        group.available.push(classRecord);
      } else {
        group.lockedClassCount += 1;
      }
      classesByModule.set(moduleId, group);
    }
    const data = modules.map((moduleRecord) => {
      const classGroup = classesByModule.get(String(moduleRecord._id));
      return {
        ...serialize(moduleRecord),
        classes: serialize(classGroup?.available ?? []),
        lockedClassCount: classGroup?.lockedClassCount ?? 0,
      };
    });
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
      level: body.level,
      course: body.course,
    });
    return NextResponse.json({ data: serialize(moduleRecord.toObject()) }, { status: 201 });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

