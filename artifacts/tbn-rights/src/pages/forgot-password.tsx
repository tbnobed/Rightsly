import { useState } from "react";
import { Link } from "wouter";
import { useRequestPasswordReset } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MailCheck, ShieldAlert } from "lucide-react";
import {
  AuthCard,
  apiErrorMessage,
  authInputClassName,
  authLabelClassName,
  authLinkClassName,
  authPrimaryButtonClassName,
} from "@/components/auth-card";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const requestReset = useRequestPasswordReset();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    try {
      await requestReset.mutateAsync({ data: { email: trimmed } });
      setSentTo(trimmed);
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't send a reset link right now. Please try again."));
    }
  };

  return (
    <AuthCard title="Forgot password" description="Enter your email and we'll send you a link to reset your password.">
      {sentTo ? (
        <div className="space-y-5" data-testid="text-reset-requested">
          <div className="p-4 rounded-md border border-[#1D9E75]/30 bg-[#1D9E75]/10 flex items-start gap-3">
            <MailCheck className="w-5 h-5 text-[#3cc79b] shrink-0 mt-0.5" />
            <p className="text-sm text-[#d7efe5] leading-relaxed">
              If an active account exists for <span className="font-medium">{sentTo}</span>, a reset link is on its way.
              The link expires in 1 hour. Check your spam folder if it doesn't arrive.
            </p>
          </div>
          <p className="text-center text-sm">
            <Link href="/login" className={authLinkClassName}>Back to sign in</Link>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-md flex items-start gap-3" role="alert">
              <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-200 leading-tight">{error}</p>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="reset-email" className={authLabelClassName}>Email address</Label>
            <Input
              id="reset-email"
              type="email"
              autoComplete="email"
              placeholder="name@tbn.tv"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={authInputClassName}
              data-testid="input-reset-email"
            />
          </div>
          <Button type="submit" className={`${authPrimaryButtonClassName} mt-2`} disabled={requestReset.isPending} data-testid="button-send-reset">
            {requestReset.isPending ? "Sending..." : "Send reset link"}
          </Button>
          <p className="text-center text-sm">
            <Link href="/login" className={authLinkClassName}>Back to sign in</Link>
          </p>
        </form>
      )}
    </AuthCard>
  );
}
