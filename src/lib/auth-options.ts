import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { connectToDatabase } from "@/lib/mongodb";
import { UserModel } from "@/lib/models";
import type { Role } from "@/types/user";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        await connectToDatabase();
        const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const adminPassword = process.env.ADMIN_PASSWORD;
        if (adminEmail && email === adminEmail) {
          if (!adminPassword || adminPassword.length < 12) return null;
          const submitted = Buffer.from(password);
          const configured = Buffer.from(adminPassword);
          if (
            submitted.length !== configured.length ||
            !timingSafeEqual(submitted, configured)
          ) {
            return null;
          }

          const admin = await UserModel.findOneAndUpdate(
            { email: adminEmail },
            {
              $set: {
                username: "CPS Academy Admin",
                passwordHash: await bcrypt.hash(adminPassword, 12),
                role: "admin",
              },
            },
            { upsert: true, new: true, runValidators: true }
          ).lean();

          return {
            id: String(admin._id),
            email: admin.email,
            name: admin.username,
            role: "admin",
          };
        }

        const user = await UserModel.findOne({ email })
          .select("+passwordHash")
          .lean();
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
          return null;
        }

        return {
          id: String(user._id),
          email: user.email,
          name: user.username,
          role: user.role as Role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role as Role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.role = (token.role as Role | undefined) ?? null;
      }
      return session;
    },
  },
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/login" },
};

