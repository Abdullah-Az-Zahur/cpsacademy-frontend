import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { PasswordResetRequestModel, UserModel } from "@/lib/models";
import { readJsonObject } from "@/lib/api-auth";
import { sendAdminNotification } from "@/lib/mailer";

const genericResponse = {
  message: "If an account exists for that email, an admin will review the reset request.",
};

export async function POST(request: Request) {
  const { body, response } = await readJsonObject(request);
  if (response || !body) return response!;

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const userExists =
      email !== process.env.ADMIN_EMAIL?.trim().toLowerCase() &&
      (await UserModel.exists({ email }));
    if (userExists) {
      try {
        const alreadyPending = await PasswordResetRequestModel.exists({
          email,
          status: "pending",
        });
        await PasswordResetRequestModel.findOneAndUpdate(
          { email, status: "pending" },
          {
            $setOnInsert: {
              email,
              status: "pending",
              requestedAt: new Date(),
            },
          },
          { upsert: true, new: true, runValidators: true }
        );
        if (!alreadyPending) {
          try {
            await sendAdminNotification({
              subject: "CPS Academy: password reset request",
              text: [
                `A password reset was requested for ${email}.`,
                "",
                "Review and handle it from Dashboard > Password Requests.",
                `${process.env.NEXTAUTH_URL}/dashboard`,
              ].join("\n"),
            });
          } catch (mailError: unknown) {
            console.error("Could not email password reset request:", mailError);
          }
        }
      } catch (error: unknown) {
        if (
          !(
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
          )
        ) {
          throw error;
        }
      }
    }

    return NextResponse.json(genericResponse, { status: 202 });
  } catch (error: unknown) {
    console.error("Could not submit password reset request:", error);
    return NextResponse.json({ error: "Password reset service is unavailable" }, { status: 503 });
  }
}
