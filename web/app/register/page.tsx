import type { Metadata } from "next";

import { NoEmail, PublicShell } from "@/components/public-shell";
import { emailWorks } from "@/lib/api";

import { RegisterForm } from "./form";

export const metadata: Metadata = { title: "Register your practice" };

export default async function RegisterPage() {
  return (
    <PublicShell
      title="Register your practice"
      lead="Send prior-authorization requests with the clinical notes, follow each one, and answer when the reviewer asks for more. Decisions arrive by email with their reason."
    >
      {(await emailWorks()) ? (
        <RegisterForm />
      ) : (
        <NoEmail>Registering confirms your email address with a link, and this site does not send email yet.</NoEmail>
      )}
    </PublicShell>
  );
}
