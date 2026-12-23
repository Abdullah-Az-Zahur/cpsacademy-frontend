"use client";

import type { User } from "@/types/user";
import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function logout() {
  void signOut({ callbackUrl: "/login" });
}

export function useAuth(redirectToLogin = false) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated" && redirectToLogin) {
      router.replace("/login");
    }
  }, [redirectToLogin, router, status]);

  const user: User | null = session?.user
    ? {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name ?? undefined,
        username: session.user.name ?? undefined,
        role: session.user.role ?? null,
      }
    : null;

  return { user, loading: status === "loading" };
}
