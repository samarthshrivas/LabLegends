import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a LabLegends account with a pseudonymous display name.",
};

export default function SignUpPage() {
  return <AuthForm variant="sign-up" />;
}
