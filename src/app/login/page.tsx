import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/setup");
  }

  const params = await searchParams;
  const initialError =
    params.error === "unauthorized_email"
      ? "Akun ini tidak diizinkan mengakses portal Owner."
      : undefined;

  return <LoginForm initialError={initialError} />;
}
