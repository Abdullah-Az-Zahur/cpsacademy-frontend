import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import { UserModel } from "@/lib/models";
import type { Role } from "@/types/user";

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  await connectToDatabase();
  const user = await UserModel.findById(session.user.id)
    .select("email username role")
    .lean();
  if (!user) return null;

  return {
    id: String(user._id),
    email: user.email,
    name: user.username,
    role: user.role as Role,
  };
}

export async function requireRole(allowedRoles: Role[]) {
  let user: Awaited<ReturnType<typeof getCurrentUser>>;
  try {
    user = await getCurrentUser();
  } catch (error: unknown) {
    console.error("Could not verify the current user:", error);
    return {
      user: null,
      response: NextResponse.json({ error: "Authentication service unavailable" }, { status: 503 }),
    };
  }
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      user: null,
      response: NextResponse.json({ error: "You do not have permission" }, { status: 403 }),
    };
  }

  return { user, response: null };
}

export function serialize<T>(value: T): T {
  if (Array.isArray(value)) return value.map(serialize) as T;
  if (!value || typeof value !== "object") return value;
  if (value instanceof Date) return value.toISOString() as T;
  if ("toHexString" in value && typeof value.toHexString === "function") {
    return value.toHexString() as T;
  }

  const source = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(source)) {
    if (key === "__v" || key === "passwordHash" || key === "author") continue;
    if (key === "_id") {
      result.id = String(item);
      result.documentId = String(item);
    } else {
      result[key] = serialize(item);
    }
  }
  return result as T;
}

export function errorResponse(error: unknown) {
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError ||
    error instanceof SyntaxError
  ) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    return NextResponse.json({ error: "A record with that unique value already exists" }, { status: 409 });
  }
  console.error("API request failed:", error);
  return NextResponse.json({ error: "An unexpected server error occurred" }, { status: 500 });
}

export async function readJsonObject(request: Request) {
  try {
    const value: unknown = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return {
        body: null,
        response: NextResponse.json({ error: "Request body must be a JSON object" }, { status: 400 }),
      };
    }
    return { body: value as Record<string, unknown>, response: null };
  } catch {
    return {
      body: null,
      response: NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 }),
    };
  }
}

