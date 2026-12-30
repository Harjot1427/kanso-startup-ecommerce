# Kanso Studio — Full-Stack MERN Startup E-Commerce Platform

A complete, production-ready, responsive e-commerce storefront and protected admin dashboard built with the **MERN** stack (MongoDB, Express.js, React + Vite, Node.js), **Tailwind CSS**, **Zustand**, **Framer Motion**, **Razorpay**, **Cash on Delivery**, and **Cloudinary**.

---

## Key Features

### Customer Storefront
- **Editorial Warm-Minimalist UI**: Responsive desktop, tablet, and mobile layouts with shimmer loading skeletons, toast feedback, smooth page transitions, and custom empty states.
- **Dynamic Storefront**: Store branding, hero carousel, promotional banners, categories, shipping thresholds, social links, and contact details are driven directly from MongoDB (`StoreSettings` & `Banner`).
- **Catalog & Search**: Debounced live search dropdown, server-side pagination, filtering by category, price range, availability, and promotional discounts, plus sorting by newest, popularity, price, and ratings.
- **Product Details**: Multi-image gallery with hover zoom and lightbox, size & color variant selection, real-time stock limits, **Add to Cart**, **Buy Now**, **Wishlist**, verified customer reviews, and complementary product recommendations.
- **Persistent Cart & Checkout**: Server-synced MongoDB cart (with guest `localStorage` cart merge upon sign-in), backend-validated coupon codes, saved shipping addresses, **Razorpay** online payment with signature verification + retry flow on failure, **Cash on Delivery (COD)**, and downloadable **PDF tax invoices**.
- **Customer Account**: Update profile, manage multiple shipping addresses, change password, track order status step-by-step, cancel eligible orders (automatically restoring stock), download PDF invoices, and manage wishlist.

### Protected Admin Dashboard (`/admin`)
- **Overview Analytics**: Real-time revenue, total orders, customers, active products, pending/delivered counts, interactive 6-month revenue & sales chart, low-stock alerts, and recent orders table.
- **Product & Category Management**: Create, edit, publish/hide, archive/restore, or delete products & categories; upload multiple images via **Multer + Cloudinary** (or paste direct image URLs); manage sizes, colors, and stock levels.
- **Order & Refund Management**: Search/filter orders, update fulfillment statuses (`Pending` → `Confirmed` → `Processing` → `Shipped` → `Delivered` → `Cancelled`), attach courier tracking numbers, approve/reject customer cancellation requests, record refunds, and download customer PDF invoices.
- **Customer & Coupon Management**: Search customers, inspect customer order history, block/unblock accounts, and create percentage or fixed discount coupons with expiration dates and minimum order thresholds.
- **Website Management**: Edit store name, tagline, logo, announcement strip, hero/promo banners, featured product curation, shipping charges, free-shipping threshold, COD toggle, contact details, and social media links without touching code.

---

## Project Structure

```
startup-ecommerce/
├── backend/
│   ├── src/
│   │   ├── config/          # env, MongoDB, Cloudinary, Razorpay helpers
│   │   ├── controllers/     # auth, user, store, product, category, cart, wishlist, coupon, order, payment, admin
│   │   ├── middleware/      # JWT auth & role guard, Zod validator, Multer upload, error handler
│   │   ├── models/          # 11+ Mongoose schemas (User, Product, Category, Cart, Wishlist, Order, Payment, Coupon, Review, StoreSettings, Banner, Engagement)
│   │   ├── routes/          # RESTful APIs under /api/v1/
│   │   ├── scripts/         # seed.js, seedData.js, startDemoServer.js
│   │   ├── services/        # emailService (Nodemailer), invoiceService (PDFKit), stockService (atomic stock/restore)
│   │   ├── utils/           # ApiError, asyncHandler, slugify, server-side pricing
│   │   ├── validators/      # Zod request validation schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               # Vitest + Supertest + mongodb-memory-server integration tests
│   ├── .env.example
│   ├── package.json
│   └── vitest.config.js
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client with JWT interceptor
│   │   ├── components/      # Navbar, Footer, CartDrawer, ProductCard, AdminLayout, AdminImageUploader, Skeletons
│   │   ├── pages/           # Shop, ProductDetail, Cart, Checkout, OrderConfirmation, Account, Auth, Info/Policy, Admin pages
│   │   ├── store/           # Zustand stores (auth, cart, wishlist, storeConfig)
│   │   └── utils/           # Currency formatting, debounce, status badges
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vercel.json
├── package.json
└── render.yaml
```

---

## Local Development Setup

### Prerequisites
- **Node.js** `>= 20.x` and **npm**
- **MongoDB Atlas** cluster (or local MongoDB server). *(Optional quick preview without external MongoDB: `npm --prefix backend run dev:demo` starts an in-memory MongoDB seeded automatically.)*

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the example environment files and fill in your credentials:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

*(On Windows PowerShell use `Copy-Item backend\.env.example backend\.env` and `Copy-Item frontend\.env.example frontend\.env`.)*

### 3. Seed the Database
Populates **5 categories**, **22 realistic products**, **3 coupons** (`WELCOME10`, `FLAT300`, `STUDIO15`), **3 homepage banners**, **verified reviews**, **sample orders**, **1 admin account**, and **1 test customer account**:

```bash
npm run seed
```

Default seeded credentials (override via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `backend/.env`):
- **Admin Dashboard**: `admin@kansostudio.com` / `Admin@12345`
- **Customer Account**: `customer@kansostudio.com` / `Customer@12345`

### 4. Start Backend & Frontend
Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```

*(Quick Demo Mode without MongoDB Atlas: run `npm --prefix backend run dev:demo` in Terminal 1 and `npm run dev:frontend` in Terminal 2.)*

### 5. Run Automated Backend Tests
```bash
npm run test:backend
```

---

## External Service Configuration

### 1. MongoDB Atlas Setup
1. Sign up at [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0 Shared Cluster**.
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, add your current IP (or `0.0.0.0/0` for Render deployment).
4. Click **Connect → Drivers**, copy the SRV connection string, and paste it into `MONGODB_URI` in `backend/.env`:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/kanso_ecommerce?retryWrites=true&w=majority
   ```

### 2. Razorpay Configuration (Online Payments)
1. Create a [Razorpay](https://razorpay.com) account and switch to **Test Mode** during development.
2. Go to **Account & Settings → API Keys → Generate Test Key**.
3. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to `backend/.env`, and add `VITE_RAZORPAY_KEY_ID` to `frontend/.env` (**never** put `RAZORPAY_KEY_SECRET` in `frontend/.env`).
4. For webhooks in production: under **Webhooks**, set your URL to `https://<your-render-api>/api/v1/payments/razorpay/webhook`, subscribe to `payment.captured`, `payment.failed`, and `order.paid`, and set `RAZORPAY_WEBHOOK_SECRET` in `backend/.env`.
   - *Note: Until Razorpay keys are added, Cash on Delivery (COD) works seamlessly out of the box, and the checkout page informs customers if Razorpay keys are not yet configured.*

### 3. Cloudinary Configuration (Image Uploads)
1. Create a free account at [Cloudinary](https://cloudinary.com).
2. From the **Programmable Media Dashboard**, copy **Cloud Name**, **API Key**, and **API Secret**.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env`.
   - *Note: In the Admin Dashboard, if Cloudinary keys are not yet set, admins can still add products, categories, and banners by pasting image URLs directly.*

### 4. SMTP Email Configuration (Optional for Dev)
- Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `backend/.env` (e.g., Gmail App Password, Brevo, or Resend SMTP) to deliver live order confirmation and password reset emails. When left unset in development, email previews are logged safely to the backend console.

---

## Deployment Guide

### Backend on Render
1. Push your repository to GitHub.
2. In **Render**, create a **New Blueprint** (uses the included `render.yaml`) or a **New Web Service** pointing to `backend/` (`buildCommand: npm install`, `startCommand: npm start`).
3. Set all environment variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-vercel-domain.vercel.app`, Razorpay keys, Cloudinary keys, SMTP keys).
4. Verify deployment health at `GET https://<your-service>.onrender.com/api/v1/health`.

### Frontend on Vercel
1. Import the project in **Vercel** and set the **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`). `frontend/vercel.json` is preconfigured for React Router SPA rewrites.
3. Add environment variables in Vercel:
   - `VITE_API_URL=https://<your-render-api>.onrender.com/api/v1`
   - `VITE_RAZORPAY_KEY_ID=rzp_live_or_test_key`
4. Deploy and update `CLIENT_URL` on Render to match your Vercel URL.
