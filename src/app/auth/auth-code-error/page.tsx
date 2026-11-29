import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-form";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Sign-in link problem",
  description: "The confirmation or password reset link could not be verified.",
};

export default function AuthCodeErrorPage() {
  return (
    <AuthShell
      eyebrow="Sign-in help"
      title="That link didn't work"
      description="The confirmation or reset link may have expired, been used already, or been changed."
    >
      <div className="panel space-y-5 p-5 sm:p-6">
        <p role="alert" className="rounded-lg border border-negative/30 bg-negative-soft px-3 py-2 text-sm leading-relaxed text-negative">
          For your security, links work once and only on this site. Request a fresh link to continue.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Link href="/login" className={buttonStyles("primary", "lg", "w-full")}>
            Back to sign in
          </Link>
          <Link href="/recover" className={buttonStyles("outline", "lg", "w-full")}>
            Request a new link
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
