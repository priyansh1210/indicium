import type { Metadata } from "next";

import { NoEmail, PublicShell } from "@/components/public-shell";
import { emailWorks } from "@/lib/api";

import { ForgotForm } from "./form";

export const metadata: Metadata = { title: "Reset your password" };

export default async function ForgotPasswordPage() {
  return (
    <PublicShell
      title="Reset your password"
      lead="Enter the email address you sign in with. We send a link that lets you choose a new password; it works once, for an hour."
    >
      {(await emailWorks()) ? (
        <ForgotForm />
      ) : (
        <NoEmail>
          This site does not send email yet, so a reset link cannot reach you. Your administrator can make one
          for you from People.
        </NoEmail>
      )}
    </PublicShell>
  );
}
