"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const ROLE_OPTIONS = [
  { label: "Normal User", value: "normal_user" },
  { label: "Student", value: "student" },
  { label: "Developer (admin approval required)", value: "developer" },
  { label: "Social Media Manager (admin approval required)", value: "social_media_manager" },
];

function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [roleType, setRoleType] = useState(ROLE_OPTIONS[0].value);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email || !password) {
      setError("Email and password are required.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    const safeUsername = username.trim() || email.split("@")[0];

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          username: safeUsername,
          role: roleType,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        accessRequestPending?: boolean;
        notificationSent?: boolean | null;
      };
      if (!response.ok) throw new Error(data.error || "Registration failed.");

      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (!result?.ok) throw new Error("Account created. Please sign in.");
      if (data.accessRequestPending) {
        setInfo(
          data.notificationSent
            ? "Account created with normal-user access. Your staff-role request was emailed to the admin for approval."
            : "Account created with normal-user access. Your role request is saved for admin review, but its email notification could not be sent."
        );
      } else {
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Login failed");
      }
    } finally {
      setLoading(false);
    }

  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-md"
    >
      <Card className="shadow-lg border border-gray-200">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-semibold">
            Sign up to your account
          </CardTitle>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {info && (
              <div role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
                <p>{info}</p>
                <Link href="/dashboard" className="mt-2 inline-block font-semibold underline">
                  Open dashboard
                </Link>
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="userName"> Username</Label>
              <Input
                id="userName"
                type="text"
                placeholder="Please enter your name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                minLength={6}
                maxLength={128}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="roleType">Role</Label>
              <select
                id="roleType"
                value={roleType}
                onChange={(e) => setRoleType(e.target.value)}
                className="border rounded-md p-2"
                required
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500">
                Staff role requests are reviewed by an administrator. Until approval, your account has normal-user access.
              </p>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 mt-5">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign up"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </motion.div>
  );
}

export default SignupForm;
