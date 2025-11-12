import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SignupContent from "./SignupContent";

export const metadata: Metadata = {
  title: "Create Admin Account | Tathasstu",
};

export default function SignupPage() {
  const isDevelopment = process.env.NODE_ENV !== "production";

  if (!isDevelopment) {
    redirect("/login");
  }

  return <SignupContent />;
}

