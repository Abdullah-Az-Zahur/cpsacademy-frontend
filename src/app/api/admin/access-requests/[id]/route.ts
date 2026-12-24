import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { AccessRequestModel, UserModel } from "@/lib/models";
import { errorResponse, readJsonObject, requireRole } from "@/lib/api-auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requireRole(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid access request id" }, { status: 400 });
    }
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    if (body.action !== "approve" && body.action !== "reject") {
      return NextResponse.json({ error: "Choose approve or reject" }, { status: 400 });
    }

    await connectToDatabase();
    const accessRequest = await AccessRequestModel.findOne({
      _id: id,
      status: "pending",
    }).lean();
    if (!accessRequest) {
      return NextResponse.json({ error: "Access request not found or already handled" }, { status: 404 });
    }
    const user = await UserModel.findById(accessRequest.user).select("_id email").lean();
    if (!user || user.email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) {
      return NextResponse.json({ error: "The requesting account cannot be found" }, { status: 404 });
    }

    const nextStatus = body.action === "approve" ? "approved" : "rejected";
    const updatedRequest = await AccessRequestModel.findOneAndUpdate(
      { _id: id, status: "pending" },
      {
        $set: {
          status: nextStatus,
          resolvedAt: new Date(),
          resolvedBy: auth.user!.email,
        },
      },
      { new: true }
    );
    if (!updatedRequest) {
      return NextResponse.json({ error: "Access request was already handled" }, { status: 409 });
    }

    if (body.action === "approve") {
      try {
        const updatedUser = await UserModel.updateOne(
          { _id: user._id },
          { $set: { role: accessRequest.requestedRole } }
        );
        if (updatedUser.matchedCount !== 1) {
          await AccessRequestModel.updateOne(
            { _id: id, status: "approved" },
            {
              $set: { status: "pending" },
              $unset: { resolvedAt: 1, resolvedBy: 1 },
            }
          );
          return NextResponse.json({ error: "Account no longer exists" }, { status: 404 });
        }
      } catch (error: unknown) {
        await AccessRequestModel.updateOne(
          { _id: id, status: "approved" },
          {
            $set: { status: "pending" },
            $unset: { resolvedAt: 1, resolvedBy: 1 },
          }
        );
        throw error;
      }
    }

    return NextResponse.json({ success: true, status: nextStatus });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
