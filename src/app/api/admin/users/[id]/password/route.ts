import bcrypt from "bcryptjs";
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { PasswordResetRequestModel, UserModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole } from "@/lib/api-auth";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  const auth = await requireRole(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
    }
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "Password must be between 6 and 128 characters" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const target = await UserModel.findById(id).select("email").lean();
    if (!target || target.email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) {
      return NextResponse.json({ error: "User not found or cannot be reset" }, { status: 404 });
    }

    await UserModel.updateOne(
      { _id: id },
      { passwordHash: await bcrypt.hash(password, 12) }
    );
    await PasswordResetRequestModel.updateMany(
      { email: target.email, status: "pending" },
      {
        $set: {
          status: "resolved",
          resolvedAt: new Date(),
          resolvedBy: auth.user!.email,
        },
      }
    );
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
