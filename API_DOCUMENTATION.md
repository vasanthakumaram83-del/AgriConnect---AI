# 📡 AgriConnect AI — API Documentation

**Base URL:** `http://localhost:5000/api`

**Authentication:** Bearer token in Authorization header
```
Authorization: Bearer <jwt_token>
```

---

## 🔐 Authentication

### Register
```
POST /api/auth/register
```

**Body:**
```json
{
  "name": "Rajesh Kumar",
  "phone": "9999900001",
  "password": "Farmer@123",
  "role": "farmer",
  "email": "rajesh@example.com",
  "language": "kn"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "name": "Rajesh Kumar", "role": "farmer" },
    "accessToken": "eyJhbG...",
    "refreshToken": "eyJhbG..."
  }
}
```

### Login
```
POST /api/auth/login
```

**Body:**
```json
{
  "phone": "9999900001",
  "password": "Farmer@123"
}
```

### Verify OTP
```
POST /api/auth/verify-otp
```

**Body:**
```json
{
  "phone": "9999900001",
  "otp": "123456"
}
```

*Dev mode: OTP "123456" always accepted.*

### Get Current User
```
GET /api/auth/me
Authorization: Bearer <token>
```

### Refresh Token
```
POST /api/auth/refresh
```

**Body:**
```json
{
  "refreshToken": "eyJhbG..."
}
```

---

## 🌾 Products

### Create Product
```
POST /api/products
Authorization: Bearer <farmer_token>
Content-Type: multipart/form-data
```

**Fields:**
| Field | Type | Required |
|-------|------|----------|
| title | string | ✅ |
| category | enum | ✅ |
| description | string | ❌ |
| quantity | number | ✅ |
| quantityUnit | enum (kg/quintal/ton) | ✅ |
| qualityGrade | enum (A/B/C) | ✅ |
| harvestDate | date | ✅ |
| location | string | ✅ |
| state | string | ✅ |
| district | string | ❌ |
| expectedPrice | number | ✅ |
| minimumPrice | number | ✅ |
| expiresAt | date | ❌ |
| images | File[] | ❌ |

**Categories:** Rice, Wheat, Tomato, Onion, Potato, Cotton, Sugarcane, Maize, Coconut, Arecanut, Pepper, Coffee, Other

### List Products
```
GET /api/products?category=Tomato&state=Karnataka&minPrice=10&maxPrice=100&status=active&sort=newest&page=1&limit=12&search=organic
```

### Get Product Details
```
GET /api/products/:id
```

### Update Product
```
PUT /api/products/:id
Authorization: Bearer <owner_farmer_token>
```

### My Listings (Farmer)
```
GET /api/products/farmer/my-listings
Authorization: Bearer <farmer_token>
```

---

## 💰 Bidding

### Place Bid
```
POST /api/bids
Authorization: Bearer <buyer_token>
```

**Body:**
```json
{
  "productId": "product_id_here",
  "amount": 45.00,
  "quantity": 500,
  "message": "Interested in bulk purchase"
}
```

**Validation Rules:**
- `amount` ≥ product's `minimumPrice`
- `amount` > product's `currentHighestBid`
- `quantity` ≤ product's available quantity
- Buyer cannot bid on own listing
- Product must be `active` or `bidding` status

### Get Bids for Product
```
GET /api/bids/product/:productId
```

### My Bids (Buyer)
```
GET /api/bids/my-bids
Authorization: Bearer <buyer_token>
```

### Accept Bid (Farmer)
```
PATCH /api/bids/:id/accept
Authorization: Bearer <farmer_token>
```

**Rules:**
- Only product owner can accept
- Bid must be `active`
- Product must be in `bidding` status
- Atomic operation: accepts this bid, rejects all others
- Creates Transaction record
- Credits farmer reward points

### Reject Bid (Farmer)
```
PATCH /api/bids/:id/reject
Authorization: Bearer <farmer_token>
```

---

## 💳 Wallet & Payments

### Get Wallet
```
GET /api/wallet
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "balance": 50000,
    "totalDeposited": 50000,
    "totalSpent": 0
  }
}
```

### Wallet Transactions
```
GET /api/wallet/transactions?page=1&limit=20
Authorization: Bearer <token>
```

### Create Payment Order
```
POST /api/payments/create-order
Authorization: Bearer <token>
```

**Body:**
```json
{
  "amount": 10000
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "orderId": "order_xxxxx",
    "amount": 1000000,
    "currency": "INR",
    "keyId": "rzp_test_xxx"
  }
}
```

### Verify Payment
```
POST /api/payments/verify
Authorization: Bearer <token>
```

**Body:**
```json
{
  "razorpay_order_id": "order_xxxxx",
  "razorpay_payment_id": "pay_xxxxx",
  "razorpay_signature": "signature_hash"
}
```

### Payment History
```
GET /api/payments/history
Authorization: Bearer <token>
```

---

## 🎁 Rewards

### Get Rewards
```
GET /api/rewards
Authorization: Bearer <farmer_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalPoints": 500,
    "availablePoints": 450,
    "redeemedPoints": 50,
    "tier": "silver"
  }
}
```

### Reward History
```
GET /api/rewards/history
Authorization: Bearer <farmer_token>
```

### Redeem Points
```
POST /api/rewards/redeem
Authorization: Bearer <farmer_token>
```

**Body:**
```json
{
  "points": 100,
  "equipmentOrderId": "order_id"
}
```

---

## 📊 Market Intelligence

### Current Prices
```
GET /api/market/prices?crop=Tomato&state=Karnataka
```

### Price Trends
```
GET /api/market/trends?crop=Tomato&period=30
```

### Demand Analysis
```
GET /api/market/demand?state=Karnataka
```

### Crop Forecast
```
GET /api/market/forecast/Tomato
```

---

## 🤖 AI Assistant

### Chat
```
POST /api/ai/chat
Authorization: Bearer <token>
```

**Body:**
```json
{
  "message": "What is the current price of tomatoes?",
  "language": "en",
  "context": "marketplace"
}
```

### Get Recommendations
```
GET /api/ai/recommendations/:farmerId
Authorization: Bearer <farmer_token>
```

---

## 🔧 Equipment

### List Equipment
```
GET /api/equipment?category=tools&search=sprayer&sort=price_asc&page=1&limit=12
```

### Equipment Details
```
GET /api/equipment/:id
```

### Place Equipment Order
```
POST /api/equipment/orders
Authorization: Bearer <token>
```

### My Orders
```
GET /api/equipment/orders/my-orders
Authorization: Bearer <token>
```

---

## 🔔 Notifications

### Get Notifications
```
GET /api/notifications?page=1&limit=20
Authorization: Bearer <token>
```

### Mark as Read
```
PATCH /api/notifications/:id/read
Authorization: Bearer <token>
```

### Mark All as Read
```
PATCH /api/notifications/read-all
Authorization: Bearer <token>
```

---

## 👨‍💼 Admin

### Dashboard Stats
```
GET /api/admin/stats
Authorization: Bearer <admin_token>
```

### User Management
```
GET /api/admin/users?role=farmer&page=1&limit=20
PATCH /api/admin/users/:id/verify
PATCH /api/admin/users/:id/status
```

### Audit Logs
```
GET /api/admin/audit-logs?page=1&limit=50
```

---

## 🔌 Socket.IO Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `join:product` | `{ productId }` | Join product bidding room |
| `leave:product` | `{ productId }` | Leave product bidding room |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `bid:new` | `{ bid, product }` | New bid placed on a product |
| `bid:accepted` | `{ bid, transaction }` | A bid was accepted |
| `bid:rejected` | `{ bid }` | A bid was rejected |
| `listing:closed` | `{ productId }` | Product listing closed |
| `notification:new` | `{ notification }` | New notification for user |

---

## Error Responses

All errors follow this format:
```json
{
  "success": false,
  "error": "Error message here",
  "code": "ERROR_CODE"
}
```

### HTTP Status Codes
| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict (duplicate) |
| 429 | Rate Limited |
| 500 | Server Error |

## Rate Limits

| Endpoint | Limit |
|----------|-------|
| Auth endpoints | 10 requests/15 min |
| General API | 100 requests/15 min |
| Bidding | 30 requests/min |
