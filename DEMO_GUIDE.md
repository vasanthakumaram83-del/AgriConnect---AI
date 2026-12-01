# Hackathon Demonstration Guide — AgriConnect AI

This guide walks through the mandatory 18-step demonstration scenario.

## Pre-Demo Setup
```bash
# Terminal 1 (Backend)
cd server
npm install
npm run seed
npm run dev

# Terminal 2 (Frontend)
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

## Demo Credentials (Seeded)
- **Farmer 1**: Phone `9999900001` | Password `Farmer@123` (Rajesh Kumar, Karnataka)
- **Buyer 1**: Phone `9999800001` | Password `Buyer@123` (Fresh Mart — ₹50,000 Wallet)
- **Buyer 2**: Phone `9999800002` | Password `Buyer@123` (AgriTraders Co — ₹50,000 Wallet)
- **Buyer 3**: Phone `9999800003` | Password `Buyer@123` (FoodCorp Ltd — ₹50,000 Wallet)
- **Admin**: Phone `9999700001` | Password `Admin@123`

## Step-by-Step Demo Flow
1. **Farmer Registration & OTP**: Click **Start Selling Directly** (`/register/farmer`), enter a mobile number, verify with dev OTP `123456`, complete profile (State, District, Village, Crops, Language). Confirm **Registration is FREE**.
2. **List 500 kg Grade A Tomatoes**: Go to **Create Listing** (`/farmer/listings/new`), select `Tomato`, enter `500` `kg`, Grade `A`, set Expected Price `₹42/kg` and Minimum Acceptable Price `₹32/kg`, and publish.
3. **Three Competing Buyers**: Open 3 browser windows/incognito tabs and log in as Buyer 1 (`9999800001`), Buyer 2 (`9999800002`), and Buyer 3 (`9999800003`).
4. **Live Bidding**: Navigate to **Marketplace** (`/buyer/marketplace`) in all 3 buyer windows, open the Tomato listing, and place competing bids (e.g., ₹34/kg, ₹38/kg, ₹43/kg). Observe real-time Socket.IO updates on the **Live Bid Ticker**.
5. **Farmer Compares & Accepts**: On the Farmer's **Listing Detail** (`/farmer/listings/:id`), see all live bids sorted by price, compare buyers, and click **Accept Bid** on the ₹43/kg offer.
6. **Automatic Settlement & Rewards**:
   - Listing closes automatically (`bid_accepted`).
   - Transaction record is created for both Farmer and Buyer.
   - Farmer's **Reward Points** (`/farmer/rewards`) increase automatically (idempotent credit).
7. **Buyer Wallet & Razorpay Sandbox**: Open Buyer 3's **Wallet** (`/buyer/wallet`), view balance & transaction history, click **Add Money**, and complete a Razorpay Test Mode / Simulated Sandbox top-up.
8. **AgriBot & Kannada Voice**: Open the floating **AgriBot** widget, ask *"Recommend the best selling opportunity for my tomatoes"*, switch language to **Kannada (ಕನ್ನಡ)**, and click the microphone button to demonstrate Kannada voice input and speech output.
