import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { CourseModel, ModuleModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

export async function GET() {
  try {
    await connectToDatabase();
    const courses = await CourseModel.find().sort({ createdAt: -1 }).limit(100).lean();
    const data = await Promise.all(
      courses.map(async (course) => {
        const modules = await ModuleModel.find({ course: course._id }).select("title").lean();
        return { ...serialize(course), modules: serialize(modules) };
      })
    );
    return NextResponse.json({ data });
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
    if (typeof body.title !== "string" || typeof body.slug !== "string") {
      return NextResponse.json({ error: "title and slug are required" }, { status: 400 });
    }
    await connectToDatabase();
    const course = await CourseModel.create({
      title: body.title,
      slug: body.slug,
      level: body.level,
      shortDescription: body.shortDescription,
      coverImage: body.coverImage,
    });
    return NextResponse.json({ data: serialize(course.toObject()) }, { status: 201 });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

