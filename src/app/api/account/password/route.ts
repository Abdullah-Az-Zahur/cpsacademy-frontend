import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { UserModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole } from "@/lib/api-auth";
import type { Role } from "@/types/user";

const allRoles: Role[] = [
  "normal_user",
  "student",
  "developer",
  "social_media_manager",
  "admin",
];

export async function POST(request: Request) {
  const auth = await requireRole(allRoles);
  if (auth.response) return auth.response;

  try {
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { error: "New password must be between 8 and 128 characters" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const user = await UserModel.findById(auth.user!.id).select("+passwordHash");
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
