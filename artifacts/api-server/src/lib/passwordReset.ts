import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { and, eq, gt } from "drizzle-orm";
import { sendPasswordResetEmail } from "./email";

export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
export const MIN_PASSWORD_LENGTH = 8;

export function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Issues a single-use reset token for the user and emails the link.
 * Issuing a new token replaces any earlier unused one. If the email cannot be
 * sent, the stored token is cleared so no undeliverable link stays valid.
 */
export async function issuePasswordReset(
  user: { id: string; email: string; name: string },
  requestedBy: "self" | "admin",
): Promise<boolean> {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashResetToken(token);
  await db
    .update(usersTable)
    .set({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
    })
    .where(eq(usersTable.id, user.id));

  const sent = await sendPasswordResetEmail(user, token, requestedBy);
  if (!sent) {
    await db
      .update(usersTable)
      .set({ passwordResetTokenHash: null, passwordResetExpiresAt: null })
      .where(and(eq(usersTable.id, user.id), eq(usersTable.passwordResetTokenHash, tokenHash)));
  }
  return sent;
}

/**
 * Consumes a reset token and sets the new password. Returns the updated user,
 * or null when the token is invalid, expired, already used, or the account is
 * inactive. Sets passwordChangedAt so existing sessions are revoked.
 */
export async function consumePasswordReset(token: string, password: string) {
  const tokenHash = hashResetToken(token);
  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();
  const [user] = await db
    .update(usersTable)
    .set({
      passwordHash,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
      passwordChangedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(usersTable.passwordResetTokenHash, tokenHash),
        gt(usersTable.passwordResetExpiresAt, now),
        eq(usersTable.isActive, true),
      ),
    )
    .returning();
  return user ?? null;
}
