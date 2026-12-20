import type { Metadata } from "next";
import Brand from "@/components/brand";
import LoginForm from "@/components/login-form";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, mode, error } = await searchParams;

  return (
    <main className="frame flex min-h-dvh flex-col items-center py-10 sm:justify-center">
      <div className="w-full max-w-md">
        <Brand />
        {/* The other two copies of the form show at the edge. */}
        <div className="relative mt-6">
          <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 rounded-[3px] bg-pink" />
          <div aria-hidden="true" className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[3px] bg-canary" />
          <div className="sheet relative p-6 sm:p-8">
            <LoginForm
              next={safeNextPath(typeof next === "string" ? next : null)}
              initialMode={mode === "signup" ? "signup" : "signin"}
              linkFailed={error === "link"}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
