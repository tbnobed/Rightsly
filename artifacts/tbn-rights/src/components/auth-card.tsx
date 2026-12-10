import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const authInputClassName =
  "bg-[#0c1512]/60 border-[#2A3833] text-[#F4F1E9] placeholder:text-[#5F6B64] focus-visible:ring-[#1D9E75]";
export const authLabelClassName = "text-[#c9d3ce]";
export const authPrimaryButtonClassName =
  "w-full bg-[#1D9E75] hover:bg-[#178a65] text-[#F4F1E9] font-medium shadow-lg shadow-[#1D9E75]/20 transition-all";
export const authLinkClassName = "text-[#8fa098] hover:text-[#F4F1E9] underline-offset-4 hover:underline";

/** Dark branded card shared by the signed-out auth pages. */
export function AuthCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#14201C] p-4 relative overflow-hidden">
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#1D9E75]/15 via-[#14201C] to-[#14201C]" />
      </div>
      <Card className="w-full max-w-md z-10 border-[#2A3833] bg-[#101A16]/90 backdrop-blur-xl shadow-2xl">
        <CardHeader className="space-y-3 pb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-[3px] h-9 rounded-sm bg-[#C9A24B]" aria-hidden="true" />
            <CardTitle className="text-3xl font-medium text-[#F4F1E9] tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
              {title}
            </CardTitle>
          </div>
          <CardDescription className="text-[#8fa098]">{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { data?: { message?: unknown } } | null)?.data;
  return typeof data?.message === "string" && data.message ? data.message : fallback;
}
