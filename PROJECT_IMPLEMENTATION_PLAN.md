# AgriConnect AI — Project Implementation Plan

## 1. Audit Summary
- **Workspace**: Clean project directory (`c:\Users\Lenovo\OneDrive\Desktop\Agri connect  AI`).
- **Runtime**: Node.js v24.21.0, npm v11.19.0, Git v2.56.1. Python is unavailable in the current shell environment, so ML/forecasting and statistical trend modeling will be implemented in TypeScript on the Node.js backend (linear regression, moving averages, seasonal indices) with clean separation so a Python microservice can be swapped in if needed.
- **Database**: MongoDB via Mongoose ODM (configured via `MONGODB_URI`; includes an in-memory MongoDB fallback or clear connection error handling + automated tests using `mongodb-memory-server` or mocked/integration test suite).

## 2. Architecture & Modules
1. **Backend (`server/`)**: Node.js, Express, TypeScript, Mongoose, Socket.IO, JWT, bcryptjs, express-validator, Helmet, Razorpay SDK, Multer.
2. **Frontend (`client/`)**: React 18+, TypeScript, Vite, Tailwind CSS, React Router, TanStack React Query, Socket.IO Client, Recharts, Lucide Icons, React Hot Toast, Leaflet/OpenStreetMap.
3. **Core Workflows**:
   - Farmer & Buyer Registration + OTP Verification (Dev mock OTP `123456` / Firebase Phone Auth ready).
   - Free Farmer Portal: Crop listing, photo upload, status lifecycle, live bid comparison, bid acceptance/rejection, reward points.
   - Buyer Portal: Marketplace search & filters, live stock-market-style bidding, prepaid wallet, Razorpay test-mode top-up, transaction history.
   - Real-Time Bidding Engine: Atomic Mongoose operations, race-condition protection, Socket.IO live ticker & outbid alerts.
   - AgriBot AI Assistant: Multi-agent orchestration (Farmer Assistant, Market Intelligence, Bid Recommendation, Demand Forecasting, Multilingual, Transaction Guidance) with Gemini/OpenAI support + grounded data fallback.
   - Multilingual Voice System: All 22 scheduled Indian languages selectable; Web Speech API STT/TTS for English & Kannada (and supported browser locales) + Bhashini provider abstraction.
   - Market Intelligence Dashboard: Agmarknet/data.gov.in-inspired seeded datasets, historical charts, regional comparison, regression-based forecasting with confidence intervals.
   - Farmer Loyalty Rewards & Agricultural Equipment Marketplace: Idempotent reward ledger, tiering, equipment catalogue, cart, checkout with reward discount.
   - Admin Dashboard: RBAC-enforced analytics, user verification, product moderation, bid/transaction monitoring, audit logs.

## 3. Execution Phases
- [x] Phase 1: Project audit and documentation (`README.md`, `ARCHITECTURE.md`, `API_DOCUMENTATION.md`, `PROJECT_IMPLEMENTATION_PLAN.md`, `SECURITY.md`, `DEPLOYMENT_GUIDE.md`, `DEMO_GUIDE.md`)
- [ ] Phase 2: Backend setup, Mongoose models, and seed script
- [ ] Phase 3: Backend services, controllers, routes, and Socket.IO engine
- [ ] Phase 4: Backend tests & TypeScript build verification
- [ ] Phase 5: Frontend setup, design system, contexts, and API/Socket layer
- [ ] Phase 6: Public pages, Auth pages, and Layout components
- [ ] Phase 7: Farmer, Buyer, Bidding, Wallet, Market, Equipment, AI, and Admin portals
- [ ] Phase 8: Frontend build, typecheck, and end-to-end verification
