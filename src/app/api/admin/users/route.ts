import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { UserModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole } from "@/lib/api-auth";
import type { Role } from "@/types/user";

const assignableRoles: Role[] = [
  "normal_user",
  "student",
  "developer",
  "social_media_manager",
];

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const bootstrapEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const users = await UserModel.find(
      bootstrapEmail ? { email: { $ne: bootstrapEmail } } : {}
    )
      .select("email username role createdAt")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return NextResponse.json({
      data: users.map((user) => ({
        id: String(user._id),
        email: user.email,
        username: user.username,
        role: user.role,
        createdAt: user.createdAt,
      })),
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireRole(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    if (typeof body.userId !== "string" || typeof body.role !== "string") {
      return NextResponse.json({ error: "userId and role are required" }, { status: 400 });
    }
    if (!isValidObjectId(body.userId)) {
      return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
    }
    if (!assignableRoles.includes(body.role as Role)) {
      return NextResponse.json({ error: "Choose a non-admin user role" }, { status: 400 });
    }

    await connectToDatabase();
    const target = await UserModel.findById(body.userId).select("email").lean();
    if (!target || target.email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) {
      return NextResponse.json({ error: "User not found or cannot be changed" }, { status: 404 });
    }
    const user = await UserModel.findByIdAndUpdate(
      body.userId,
      { role: body.role },
      { new: true, runValidators: true }
    )
      .select("email username role")
      .lean();
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    return NextResponse.json({
      user: { id: String(user._id), email: user.email, username: user.username, role: user.role },
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
