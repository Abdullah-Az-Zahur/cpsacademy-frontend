import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { AccessRequestModel, UserModel } from "@/lib/models";
import { readJsonObject } from "@/lib/api-auth";
import { sendAdminNotification } from "@/lib/mailer";
import type { Role } from "@/types/user";

const availableRoles: Role[] = [
  "normal_user",
  "student",
  "developer",
  "social_media_manager",
];

export async function POST(request: Request) {
  try {
    const { body, response } = await readJsonObject(request);
    if (response || !body) return response!;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const requestedRole = typeof body.role === "string" ? body.role : "normal_user";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    }
    if (email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) {
      return NextResponse.json({ error: "This email is reserved for the administrator" }, { status: 409 });
    }
    if (username.length < 2 || username.length > 80) {
      return NextResponse.json({ error: "Name must be between 2 and 80 characters" }, { status: 400 });
    }
    if (password.length < 6 || password.length > 128) {
      return NextResponse.json({ error: "Password must be between 6 and 128 characters" }, { status: 400 });
    }
    if (requestedRole === "admin") {
      return NextResponse.json(
        { error: "Admin role cannot be requested during signup" },
        { status: 403 }
      );
    }
    const role = requestedRole as Role;
    if (!availableRoles.includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await UserModel.exists({ email });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const user = await UserModel.create({
      email,
      username,
      passwordHash: await bcrypt.hash(password, 12),
      role: role === "developer" || role === "social_media_manager"
        ? "normal_user"
        : role,
    });

    let notificationSent: boolean | null = null;
    if (role === "developer" || role === "social_media_manager") {
      try {
        await AccessRequestModel.create({
          user: user._id,
          email,
          username,
          requestedRole: role,
        });
        try {
          await sendAdminNotification({
            subject: `CPS Academy: ${role.replace(/_/g, " ")} access request`,
            text: [
              `${username} (${email}) created an account and requested the ${role.replace(/_/g, " ")} role.`,
              "",
              "The account currently has normal-user access. Approve or reject the request from Dashboard > Access Requests.",
              `${process.env.NEXTAUTH_URL}/dashboard`,
            ].join("\n"),
          });
          notificationSent = true;
        } catch (mailError: unknown) {
          console.error("Could not email staff access request:", mailError);
          notificationSent = false;
        }
      } catch (requestError: unknown) {
        await UserModel.findByIdAndDelete(user._id);
        throw requestError;
      }
    }

    return NextResponse.json(
      {
        user: { id: String(user._id), email: user.email, username: user.username, role: user.role },
        accessRequestPending: role === "developer" || role === "social_media_manager",
        notificationSent,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }
    console.error("Registration failed:", error);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}

