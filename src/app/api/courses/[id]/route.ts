import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { CourseModel, ModuleModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requireRole(["developer", "admin"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid course id" }, { status: 400 });
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    const updates = Object.fromEntries(
      ["title", "slug", "level", "shortDescription", "coverImage"]
        .filter((key) => key in body)
        .map((key) => [key, body[key]])
    );
    await connectToDatabase();
    const course = await CourseModel.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    return NextResponse.json({ data: serialize(course) });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const auth = await requireRole(["developer", "admin"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid course id" }, { status: 400 });
    await connectToDatabase();
    if (await ModuleModel.exists({ course: id })) {
      return NextResponse.json(
        { error: "Delete or move this course's modules before deleting the course" },
        { status: 409 }
      );
    }
    const course = await CourseModel.findByIdAndDelete(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

