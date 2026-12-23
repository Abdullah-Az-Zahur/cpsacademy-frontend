import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ClassModel, ModuleModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireRole(["developer"]);
  if (auth.response) return auth.response;
  try {
    await connectToDatabase();
    const modules = await ModuleModel.find()
      .populate("course")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    const data = await Promise.all(
      modules.map(async (moduleRecord) => {
        const classes = await ClassModel.find({ module: moduleRecord._id }).sort({ createdAt: -1 }).lean();
        return { ...serialize(moduleRecord), classes: serialize(classes) };
      })
    );
    return NextResponse.json({ data });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["developer"]);
  if (auth.response) return auth.response;
  try {
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    if (typeof body.title !== "string" || typeof body.course !== "string") {
      return NextResponse.json({ error: "title and course id are required" }, { status: 400 });
    }
    await connectToDatabase();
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

