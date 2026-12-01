# 🌾 AgriConnect AI

**Intelligent Farmer-to-Market Direct Trading and Bidding Platform**

> *"Empowering Farmers. Connecting Markets. Creating Better Prices."*

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-v20+-green)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18+-blue)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-7+-green)](https://mongodb.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-blue)](https://typescriptlang.org)

---

## 🎯 Problem Statement

Indian farmers face critical challenges:
- **Dependence on middlemen** who take large commissions
- **Lack of price transparency** in agricultural markets
- **Limited negotiation power** with individual buyers
- **Language barriers** in accessing digital platforms
- **No market intelligence** for optimal selling decisions

## 💡 Our Solution

AgriConnect AI creates a **stock-market-inspired agricultural bidding marketplace** where:
1. **Farmers list** their produce with photos, quantity, and pricing
2. **Multiple buyers compete** through real-time bids
3. **Farmers compare offers** and choose the best deal
4. **AI assistance** guides decisions in 22 Indian languages

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| 🏪 **Live Bidding Marketplace** | Real-time stock-market-style bidding with Socket.IO |
| 🤖 **AgriBot AI Assistant** | Intelligent farming companion with market insights |
| 📊 **Market Intelligence** | Price trends, demand analysis, and forecasting |
| 🗣️ **Multilingual Voice** | Support for 22 Indian languages with speech I/O |
| 🎁 **Farmer Rewards** | Loyalty points redeemable for tools and equipment |
| 💰 **Buyer Wallet** | Prepaid wallet with Razorpay integration |
| 🛒 **Equipment Shop** | Agricultural tools and supplies marketplace |
| 🔐 **Secure Payments** | Razorpay with server-side verification |
| 📱 **Mobile OTP Auth** | Phone-based authentication for rural users |
| 👨‍💼 **Admin Dashboard** | Complete platform management and analytics |

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (React)                  │
│         Vite + TypeScript + Tailwind CSS             │
│        Socket.IO Client + React Router               │
├─────────────────────────────────────────────────────┤
│                    Backend (Node.js)                  │
│       Express + TypeScript + Socket.IO Server         │
│        JWT Auth + Razorpay + AI Services             │
├─────────────────────────────────────────────────────┤
│                   Database (MongoDB)                  │
│            Mongoose ODM + Atlas Cloud                 │
│      20+ Collections + Indexes + Transactions        │
├─────────────────────────────────────────────────────┤
│                  External Services                    │
│    Razorpay │ Gemini AI │ Bhashini │ Firebase        │
└─────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js v20+ and npm v10+
- MongoDB (local or Atlas)
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/agriconnect-ai.git
cd agriconnect-ai

# Backend setup
cd server
cp .env.example .env
# Edit .env with your configuration
npm install
npm run seed    # Seed demo data

# Frontend setup
cd ../client
npm install

# Start development
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

### Demo Accounts (after seeding)

| Role | Phone | Password | Name |
|------|-------|----------|------|
| 🌾 Farmer | 9999900001 | Farmer@123 | Rajesh Kumar |
| 🌾 Farmer | 9999900002 | Farmer@123 | Lakshmi Devi |
| 🌾 Farmer | 9999900003 | Farmer@123 | Suresh Patel |
| 🛒 Buyer | 9999800001 | Buyer@123 | Fresh Mart |
| 🛒 Buyer | 9999800002 | Buyer@123 | AgriTraders Co |
| 🛒 Buyer | 9999800003 | Buyer@123 | FoodCorp Ltd |
| 👨‍💼 Admin | 9999700001 | Admin@123 | Admin |

### Environment Variables

See [`.env.example`](server/.env.example) for all configuration options.

**Required for basic operation:**
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — Secret for JWT token signing

**Optional (graceful fallback if missing):**
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — Razorpay test mode
- `GEMINI_API_KEY` — Google Gemini for AI assistant
- `BHASHINI_API_KEY` — Bhashini for Indian language support

## 📂 Project Structure

```
agriconnect-ai/
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/             # Route pages
│   │   ├── contexts/          # React contexts
│   │   ├── hooks/             # Custom hooks
│   │   ├── services/          # API service layer
│   │   ├── types/             # TypeScript types
│   │   └── config/            # App configuration
│   └── package.json
├── server/                    # Node.js backend
│   ├── src/
│   │   ├── models/            # Mongoose schemas
│   │   ├── routes/            # Express routes
│   │   ├── controllers/       # Request handlers
│   │   ├── services/          # Business logic
│   │   ├── middleware/        # Auth, validation, etc.
│   │   ├── socket/            # Socket.IO handlers
│   │   ├── scripts/           # Seed & utility scripts
│   │   └── config/            # Server configuration
│   └── package.json
├── docs/                      # Documentation
├── ARCHITECTURE.md
├── API_DOCUMENTATION.md
├── SECURITY.md
├── DEPLOYMENT_GUIDE.md
└── DEMO_GUIDE.md
```

## 🧪 Testing

```bash
# Backend tests
cd server && npm test

# Frontend build check
cd client && npm run build

# Type checking
cd server && npx tsc --noEmit
cd client && npx tsc --noEmit
```

## 📚 Documentation

- [Architecture Guide](ARCHITECTURE.md)
- [API Documentation](API_DOCUMENTATION.md)
- [Security Overview](SECURITY.md)
- [Deployment Guide](DEPLOYMENT_GUIDE.md)
- [Demo Guide](DEMO_GUIDE.md)
- [Implementation Plan](PROJECT_IMPLEMENTATION_PLAN.md)

## 🔒 Security

- JWT-based authentication with refresh tokens
- bcrypt password hashing
- Server-side Razorpay signature verification
- Input validation on all endpoints
- Rate limiting on auth endpoints
- Helmet security headers
- CORS configuration
- Role-based access control
- Audit logging

## 📊 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB with Mongoose |
| Real-time | Socket.IO |
| Auth | JWT + OTP (Firebase/mock) |
| Payments | Razorpay |
| AI | Google Gemini API (configurable) |
| Languages | Bhashini API (22 Indian languages) |
| Maps | Leaflet + OpenStreetMap |
| Charts | Recharts |

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- JNNCE Agriculture Hackathon for the problem statement
- Indian agricultural data from Agmarknet and data.gov.in
- Bhashini for Indian language NLP services
- All open-source libraries used in this project

---

**Built with ❤️ for Indian Farmers**
