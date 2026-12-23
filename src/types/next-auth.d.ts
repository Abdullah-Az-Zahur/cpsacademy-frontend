import { DefaultSession } from "next-auth";
import type { Role } from "@/types/user";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      role?: Role | null;
    } & DefaultSession["user"];
  }

  interface User {
    id?: string;
    name?: string;
    email?: string;
    role?: Role;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    email?: string;
    role?: Role;
  }
}
