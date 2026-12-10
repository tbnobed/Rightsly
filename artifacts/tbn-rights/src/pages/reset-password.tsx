import { useState } from "react";
import { Link } from "wouter";
import { useConfirmPasswordReset } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import {
  AuthCard,
  apiErrorMessage,
  authInputClassName,
  authLabelClassName,
  authLinkClassName,
  authPrimaryButtonClassName,
} from "@/components/auth-card";

const MIN_PASSWORD_LENGTH = 8;

export default function ResetPassword() {
  const [token] = useState(() => new URLSearchParams(window.location.search).get("token") ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const confirmReset = useConfirmPasswordReset();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    try {
      await confirmReset.mutateAsync({ data: { token, password } });
      // Old sessions are revoked by the server; drop any stored one too.
      localStorage.removeItem("auth_token");
      setDone(true);
    } catch (err) {
      setError(apiErrorMessage(err, "This reset link is invalid, expired, or has already been used."));
    }
  };

  if (!token) {
    return (
      <AuthCard title="Reset password" description="This reset link is missing its security code.">
        <p className="text-sm text-[#c9d3ce] mb-5">Open the link from your email again, or request a new one.</p>
        <Button asChild className={authPrimaryButtonClassName}>
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title="Password reset" description="You can now sign in with your new password.">
        <div className="space-y-5" data-testid="text-reset-complete">
          <div className="p-4 rounded-md border border-[#1D9E75]/30 bg-[#1D9E75]/10 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#3cc79b] shrink-0 mt-0.5" />
            <p className="text-sm text-[#d7efe5]">Your password was changed and you were signed out on all devices.</p>
          </div>
          <Button asChild className={authPrimaryButtonClassName} data-testid="button-go-to-login">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Reset password" description="Choose a new password for your Rightsly account.">
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-md flex items-start gap-3" role="alert">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-red-200 leading-tight space-y-1">
              <p>{error}</p>
              {error.includes("invalid, expired") && (
                <Link href="/forgot-password" className="underline">Request a new link</Link>
              )}
            </div>
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="new-password" className={authLabelClassName}>New password</Label>
          <Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={authInputClassName} data-testid="input-new-password" />
          <p className="text-xs text-[#5F6B64]">At least {MIN_PASSWORD_LENGTH} characters.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-new-password" className={authLabelClassName}>Confirm new password</Label>
          <Input id="confirm-new-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={authInputClassName} data-testid="input-confirm-new-password" />
        </div>
        <Button type="submit" className={`${authPrimaryButtonClassName} mt-2`} disabled={confirmReset.isPending} data-testid="button-reset-password">
          {confirmReset.isPending ? "Saving..." : "Reset password"}
        </Button>
        <p className="text-center text-sm">
          <Link href="/login" className={authLinkClassName}>Back to sign in</Link>
        </p>
      </form>
    </AuthCard>
  );
}
