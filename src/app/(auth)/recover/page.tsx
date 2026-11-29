import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Reset your password",
  description: "Request a same-origin password reset link for your LabLegends account.",
};

export default function RecoverPage() {
  return <AuthForm variant="recover" />;
}
