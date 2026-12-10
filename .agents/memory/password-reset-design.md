---
name: Password reset design
description: Self-service and admin-sent password reset links, session revocation, and audit redaction rules.
---
Reset links are single-use, stored only as a SHA-256 hash, expire after 1 hour, and are separate from invitation tokens. A new link replaces any unused one; a failed email send clears the stored token.

The public request endpoint always returns the same message so it cannot reveal which emails have accounts. Invite-pending and inactive users never get reset links.

Any password change (reset link or admin-set) stamps password_changed_at; the auth middleware rejects JWTs issued before it, so all existing sessions are revoked. Admins changing their own password are signed out too.

Audit logs must never contain password hashes; log a "password: changed" marker instead.

**Why:** the user asked for forgot-password plus admin-sent links (2026-12-10); the old admin user-update audit wrote the raw hash.
**How to apply:** any new path that changes a password must set password_changed_at and redact the audit entry. Any new signed-out page must be added to the frontend's public-path list or it redirects to login.
