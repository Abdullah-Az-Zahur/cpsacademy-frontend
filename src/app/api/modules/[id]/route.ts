import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ClassModel, ModuleModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole, serialize } from "@/lib/api-auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requireRole(["developer"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid module id" }, { status: 400 });
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    const updates = Object.fromEntries(
      ["title", "description", "course"]
        .filter((key) => key in body)
        .map((key) => [key, body[key]])
    );
    await connectToDatabase();
    const moduleRecord = await ModuleModel.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    if (!moduleRecord) return NextResponse.json({ error: "Module not found" }, { status: 404 });
    return NextResponse.json({ data: serialize(moduleRecord) });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const auth = await requireRole(["developer"]);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid module id" }, { status: 400 });
    await connectToDatabase();
    if (await ClassModel.exists({ module: id })) {
      return NextResponse.json(
        { error: "Delete or move this module's classes before deleting the module" },
        { status: 409 }
      );
    }
    const moduleRecord = await ModuleModel.findByIdAndDelete(id);
    if (!moduleRecord) return NextResponse.json({ error: "Module not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

