import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ClassModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireRole(["student", "developer"]);
  if (auth.response) return auth.response;
  try {
    await connectToDatabase();
    const classes = await ClassModel.find()
      .populate({ path: "module", populate: { path: "course" } })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return NextResponse.json({ data: serialize(classes) });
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
    if (typeof body.title !== "string" || typeof body.module !== "string") {
      return NextResponse.json({ error: "title and module id are required" }, { status: 400 });
    }
    await connectToDatabase();
    const classRecord = await ClassModel.create({
      title: body.title,
      videoUrl: body.videoUrl,
      duration: body.duration,
      recordAvailable: body.recordAvailable,
      resources: body.resources,
      module: body.module,
    });
    return NextResponse.json({ data: serialize(classRecord.toObject()) }, { status: 201 });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

