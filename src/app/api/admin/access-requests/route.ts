import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { AccessRequestModel } from "@/lib/models";
import { errorResponse, requireRole } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const requests = await AccessRequestModel.find({ status: "pending" })
      .sort({ requestedAt: 1 })
      .limit(100)
      .lean();
    return NextResponse.json({
      data: requests.map((request) => ({
        id: String(request._id),
        email: request.email,
        username: request.username,
        requestedRole: request.requestedRole,
        requestedAt: request.requestedAt,
      })),
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
