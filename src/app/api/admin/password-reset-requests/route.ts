import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { PasswordResetRequestModel } from "@/lib/models";
import { errorResponse, requireRole } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const requests = await PasswordResetRequestModel.find({ status: "pending" })
      .sort({ requestedAt: 1 })
      .limit(100)
      .lean();
    return NextResponse.json({
      data: requests.map((item) => ({
        id: String(item._id),
        email: item.email,
        requestedAt: item.requestedAt,
      })),
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
