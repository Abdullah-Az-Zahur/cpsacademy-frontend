import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { UserModel } from "@/lib/models";
import { readJsonObject } from "@/lib/api-auth";
import type { Role } from "@/types/user";

const availableRoles: Role[] = ["normal_user", "student"];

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
    if (username.length < 2 || username.length > 80) {
      return NextResponse.json({ error: "Name must be between 2 and 80 characters" }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json({ error: "Password must be between 8 and 128 characters" }, { status: 400 });
    }
    const role = requestedRole as Role;
    if (
      requestedRole === "developer" ||
      requestedRole === "social_media_manager" ||
      requestedRole === "admin"
    ) {
      return NextResponse.json(
        { error: "Staff roles can only be assigned by an administrator" },
        { status: 403 }
      );
    }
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
      role,
    });

    return NextResponse.json(
      { user: { id: String(user._id), email: user.email, username: user.username, role: user.role } },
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

