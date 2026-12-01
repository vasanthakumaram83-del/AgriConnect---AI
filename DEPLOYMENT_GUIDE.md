# Deployment Guide — AgriConnect AI

## 1. Prerequisites
- **MongoDB Atlas** cluster (M0 Free Tier or higher)
- **Render** account (for Backend Web Service + Frontend Static Site)
- **GitHub** public repository
- Optional API keys: Razorpay Test Mode, Google Gemini API, Bhashini API, Google Apps Script Mail Web App.

## 2. Database Setup (MongoDB Atlas)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with Read/Write access.
3. Whitelist Render's outbound IPs (or `0.0.0.0/0` for hackathon demo).
4. Copy the connection string: `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/agriconnect?retryWrites=true&w=majority`.

## 3. Backend Deployment (Render Web Service)
1. Connect your GitHub repository to Render and create a **New Web Service**.
2. Set **Root Directory** to `server`.
3. **Build Command**: `npm install && npm run build`
4. **Start Command**: `npm start`
5. **Health Check Path**: `/api/health`
6. Add Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<64-char-random-hex>`
   - `JWT_REFRESH_SECRET=<64-char-random-hex>`
   - `CLIENT_URL=https://<your-frontend>.onrender.com`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (optional for test mode)
   - `GEMINI_API_KEY` (optional)
   - `EMAIL_WEBHOOK_URL` (optional Google Apps Script URL)

## 4. Frontend Deployment (Render Static Site)
1. Create a **New Static Site** on Render from the same repository.
2. Set **Root Directory** to `client`.
3. **Build Command**: `npm install && npm run build`
4. **Publish Directory**: `dist`
5. Add Environment Variable:
   - `VITE_API_URL=https://<your-backend>.onrender.com/api`
   - `VITE_SOCKET_URL=https://<your-backend>.onrender.com`
6. Add a Rewrite Rule for SPA routing:
   - Source: `/*` → Destination: `/index.html` → Action: `Rewrite`

## 5. Seeding Production/Demo Data
Run once locally against your Atlas URI (or via Render Shell):
```bash
cd server
npm run seed
```
