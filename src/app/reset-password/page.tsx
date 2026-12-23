import { ResetPasswordForm } from "@/components/auth-screens";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <ResetPasswordForm token={token} invalid={!!error} />;
}
