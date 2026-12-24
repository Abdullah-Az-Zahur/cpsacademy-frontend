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
      return NextResponse.json({ error: "Invalid request id" }, { status: 400 });
    }
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "Temporary password must be between 6 and 128 characters" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const resetRequest = await PasswordResetRequestModel.findOne({
      _id: id,
      status: "pending",
    }).lean();
    if (!resetRequest) {
      return NextResponse.json({ error: "Reset request not found or already resolved" }, { status: 404 });
    }
    if (resetRequest.email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) {
      return NextResponse.json(
        { error: "Admin password is managed through environment settings" },
        { status: 403 }
      );
    }
    const target = await UserModel.findOne({ email: resetRequest.email }).select("_id").lean();
    if (!target) {
      return NextResponse.json({ error: "No account exists for this request" }, { status: 404 });
    }
    const passwordHash = await bcrypt.hash(password, 12);

    const resolvedRequest = await PasswordResetRequestModel.findOneAndUpdate(
      { _id: id, status: "pending" },
      {
        $set: {
          status: "resolved",
          resolvedAt: new Date(),
          resolvedBy: auth.user!.email,
        },
      },
      { new: true }
    );
    if (!resolvedRequest) {
      return NextResponse.json({ error: "Reset request was already handled" }, { status: 409 });
    }

    const updatedUser = await UserModel.updateOne(
      { _id: target._id },
      { $set: { passwordHash } }
    );
    if (updatedUser.matchedCount !== 1) {
      await PasswordResetRequestModel.updateOne(
        { _id: id, status: "resolved" },
        {
          $set: { status: "pending" },
          $unset: { resolvedAt: 1, resolvedBy: 1 },
        }
      );
      return NextResponse.json({ error: "User account no longer exists" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
