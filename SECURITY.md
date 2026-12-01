# Security Policy & Architecture — AgriConnect AI

## 1. Authentication & Session Management
- **Passwords**: Hashed with `bcryptjs` (salt rounds = 12). Never returned in API responses (`select: false` / explicit projection).
- **JWT**: Short-lived Access Tokens (`24h` default) and Refresh Tokens (`7d` default) signed with separate secrets (`JWT_SECRET`, `JWT_REFRESH_SECRET`).
- **OTP Verification**: Rate-limited OTP requests with resend cooldown (`60s`), expiration (`10m`), and attempt limits (`5` max attempts). Development mode supports clearly labelled mock OTP (`123456`); production requires a configured SMS/Firebase provider.

## 2. Authorization (RBAC)
- Every protected route uses `authenticate` middleware followed by `authorize(...roles)` (`farmer`, `buyer`, `admin`).
- Resource ownership checks are enforced server-side (e.g., only the listing's farmer can edit it or accept/reject its bids; only a buyer can place bids, and never on their own listing).
- Admin privileges are strictly enforced on the backend.

## 3. Bidding & Financial Integrity
- **Never trust client prices**: Bid amounts, quantities, wallet balances, and order totals are validated and computed server-side.
- **Atomic Operations**: Bid placement and bid acceptance use atomic MongoDB `findOneAndUpdate` conditions so concurrent bids or double-acceptance cannot corrupt state.
- **Razorpay Security**:
  - `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` stay strictly on the server.
  - Payment verification computes HMAC-SHA256 of `orderId|paymentId` using `crypto.timingSafeEqual`.
  - Webhook verification validates `x-razorpay-signature`.
  - Idempotency keys prevent duplicate wallet credits or reward points.
- **Wallet Ledger**: Immutable append-only `WalletLedger` records every credit/debit with `previousBalance` and `newBalance`. Negative balances are blocked at both service and schema levels.

## 4. API & Infrastructure Hardening
- `helmet` for secure HTTP headers.
- `cors` restricted to configured `CLIENT_URL`.
- `express-rate-limit` on auth, bidding, and general API routes.
- `express-validator` for strict input sanitization and type checking.
- `multer` file upload restrictions (image MIME types only, max 5MB per file).
- Centralized error handler that strips stack traces and internal secrets in production.
- `AdminAuditLog` records sensitive administrative and financial actions.

## 5. Secrets Management
- `.env` is excluded via `.gitignore`.
- `.env.example` contains placeholder values only.
- Never log OTPs, JWTs, or API secrets in production logs.
