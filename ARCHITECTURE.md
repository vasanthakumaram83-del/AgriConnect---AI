# 🏗️ AgriConnect AI — Architecture Document

## System Overview

AgriConnect AI is a full-stack agricultural trading platform built with a modern three-tier architecture: a React SPA frontend, a Node.js/Express REST + WebSocket backend, and a MongoDB document database.

## High-Level Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                        CLIENT TIER                                  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              React 18 + TypeScript + Vite                     │  │
│  │  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌───────────────┐   │  │
│  │  │  Pages   │ │Components│ │ Contexts │ │  Services     │   │  │
│  │  │(Routing) │ │  (UI)    │ │(State)   │ │ (API calls)   │   │  │
│  │  └─────────┘ └──────────┘ └──────────┘ └───────────────┘   │  │
│  │                                                               │  │
│  │  Tailwind CSS │ React Query │ Socket.IO Client │ Recharts    │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                              │ HTTPS + WSS                          │
├──────────────────────────────┼─────────────────────────────────────┤
│                        SERVER TIER                                  │
│                              ▼                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │          Node.js + Express + TypeScript                       │  │
│  │                                                               │  │
│  │  ┌─────────┐ ┌────────────┐ ┌──────────┐ ┌──────────────┐  │  │
│  │  │  Routes  │ │Controllers │ │ Services │ │  Middleware   │  │  │
│  │  │  (API)   │ │ (Handlers) │ │ (Logic)  │ │(Auth/Valid.)  │  │  │
│  │  └─────────┘ └────────────┘ └──────────┘ └──────────────┘  │  │
│  │                                                               │  │
│  │  ┌────────────────┐  ┌────────────────┐                      │  │
│  │  │  Socket.IO      │  │  External APIs │                      │  │
│  │  │  (Real-time)    │  │  (Razorpay,    │                      │  │
│  │  │                 │  │   Gemini, etc.) │                      │  │
│  │  └────────────────┘  └────────────────┘                      │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                              │ MongoDB Driver                       │
├──────────────────────────────┼─────────────────────────────────────┤
│                        DATA TIER                                    │
│                              ▼                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                   MongoDB Atlas                               │  │
│  │                                                               │  │
│  │  Users │ Products │ Bids │ Transactions │ Wallets │ Rewards  │  │
│  │  Payments │ Equipment │ Notifications │ MarketPrices │ Audit  │  │
│  │                                                               │  │
│  │  Indexes │ Validation │ Atomic Operations                     │  │
│  └──────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
```

## Module Architecture

### 1. Authentication Module
- Phone + password registration
- JWT access tokens (24h) + refresh tokens (7d)
- OTP verification (Firebase/mock in dev)
- Role-based access: `farmer`, `buyer`, `admin`
- Middleware chain: `authenticate → roleGuard → handler`

### 2. Product & Listing Module
- CRUD operations for crop listings
- Status machine: Draft → Active → Bidding → Bid Accepted → Sold
- Text search indexing on title + description
- Multi-filter query builder (category, state, price, quality)
- Image upload via Multer

### 3. Real-Time Bidding Engine (Core Feature)
```
Buyer places bid
       │
       ▼
┌─────────────────┐
│  Validate bid    │ ← Amount ≥ minimum, > current highest
│  (server-side)   │ ← Buyer ≠ Farmer, product is active
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Atomic MongoDB  │ ← findOneAndUpdate with conditions
│  update          │ ← Prevents race conditions
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Emit Socket.IO  │ ← 'bid:new' to product room
│  events          │ ← 'notification:new' to farmer
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Notify outbid   │ ← Previous highest bidder notified
│  buyers          │
└─────────────────┘
```

### 4. Financial Module
- **Wallet**: Balance ledger with every credit/debit recorded
- **Payments**: Razorpay order → checkout → verification → wallet credit
- **Transactions**: Records of bid acceptances and settlements
- **Idempotency**: Every financial operation uses unique keys to prevent duplicates

### 5. AI Assistant Module
- Configurable LLM backend (Gemini API primary)
- Rule-based fallback when no API key configured
- Agricultural knowledge context injection
- Market data grounding for price queries
- Multilingual support via Bhashini API

### 6. Market Intelligence Module
- Crop price aggregation from seeded/imported data
- Trend analysis and visualization data
- Demand forecasting (statistical methods)
- Regional price comparison

## Data Flow — Complete Bidding Workflow

```
1. Farmer registers → User + FarmerProfile created
2. Farmer lists product → Product (status: active)
3. Buyer discovers product → GET /api/products with filters
4. Buyer places bid → POST /api/bids
   - Server validates all business rules
   - Atomic update: Product.currentHighestBid, Bid created
   - Socket.IO: broadcast to product room
5. More buyers bid → Steps 3-4 repeat, outbid notifications sent
6. Farmer reviews bids → GET /api/bids/product/:id
7. Farmer accepts bid → PATCH /api/bids/:id/accept
   - Atomic: Bid accepted, others rejected, Product status updated
   - Transaction record created
   - Reward points credited (idempotent)
   - All parties notified via Socket.IO
8. Payment settlement → Buyer wallet debited (or external payment)
9. Transaction completed → Status updated, audit logged
```

## Security Architecture

```
Request → Rate Limiter → CORS → Helmet → Auth Middleware → Role Guard → Validation → Controller → Service → Database
                                                                                                        │
                                                                                                   Audit Log
```

## Database Schema Relationships

```
User ──┬── FarmerProfile
       ├── BuyerProfile
       ├── Wallet ── WalletLedger
       ├── Reward ── RewardLedger
       └── Notification

Product ── Farmer (User)
   │
   └── Bid ── Buyer (User)
        │
        └── Transaction ── Payment
```

## Deployment Architecture

```
┌─────────────┐     ┌─────────────┐     ┌──────────────┐
│   Render     │     │   Render     │     │  MongoDB     │
│   Static     │────▶│   Web        │────▶│  Atlas       │
│   (Frontend) │     │  (Backend)   │     │  (Database)  │
└─────────────┘     └─────────────┘     └──────────────┘
                           │
                    ┌──────┴──────┐
                    │  External    │
                    │  Services    │
                    │ (Razorpay,   │
                    │  Gemini,     │
                    │  Bhashini)   │
                    └─────────────┘
```

## Technology Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Frontend Framework | React + Vite | Fast development, large ecosystem |
| Styling | Tailwind CSS | Utility-first, consistent design |
| Backend | Express + TypeScript | Mature, well-documented |
| Database | MongoDB + Mongoose | Flexible schema for varied product data |
| Real-time | Socket.IO | Reliable WebSocket with fallbacks |
| Auth | JWT + OTP | Stateless auth suitable for farmers with phones |
| Payments | Razorpay | Indian market leader, good test mode |
| AI | Gemini API | Generous free tier, multilingual capability |
