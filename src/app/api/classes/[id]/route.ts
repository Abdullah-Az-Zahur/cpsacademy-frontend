import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ClassModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requireRole(["developer"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid class id" }, { status: 400 });
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    const updates = Object.fromEntries(
      ["title", "videoUrl", "duration", "recordAvailable", "resources", "module"]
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
  const auth = await requireRole(["developer"]);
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

