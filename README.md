# CampusSwap — Student Resource Exchange Platform

CampusSwap is an exclusive student marketplace built with **React.js (JavaScript)**, **Tailwind CSS**, **React Router**, **Lucide React**, and a **Supabase-ready service layer** for buying, selling, and exchanging textbooks, lab gear, calculators, engineering tools, notes, and stationery on campus.

## Key Features
- **Landing Page**: Search bar, featured categories, featured & recently listed products, How It Works, Why Choose CampusSwap, and clearly marked sample community statistics.
- **Marketplace**: Search, category filter, condition filter, price slider, Money-Free Exchange toggle, campus filter, sorting, and rule-based **Smart Product Matching**.
- **Product Details**: Multi-image gallery, condition & campus badges, Purchase Request modal, Money-Free Exchange Proposal modal, Contact Seller chat launcher, Wishlist toggle, and Listing Report flow.
- **Upload Item**: Form validation, multi-image previews (`FileReader` / Supabase Storage), Money-Free Exchange toggle, and preferred swap item tags.
- **Student Chat**: Conversations list, product context, message timestamps, empty state, and Supabase Realtime channel subscription hooks.
- **Student Dashboard**: Profile editor with smart-matching interests, My Listed Products, Wishlist, Incoming & Sent Requests with `Pending`, `Accepted`, `Rejected`, and `Completed` status management.
- **Admin Dashboard**: Role-restricted console to review reported products, remove inappropriate listings, verify college emails, and suspend/restore accounts.
- **Supabase Readiness**: Modular services in `src/services/` (`authService`, `profileService`, `productService`, `storageService`, `wishlistService`, `requestService`, `chatService`, `adminService`) + `supabase/schema.sql`.

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

## Connecting Supabase (Optional for Live Backend)
By default, CampusSwap runs in **Interactive Demo Mode** using local state and `localStorage` so every feature can be tested immediately without keys.

To connect a live Supabase project:
1. Copy `.env.example` to `.env` and set your public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (never expose `service_role` keys in frontend code).
2. Run `supabase/schema.sql` in your Supabase SQL Editor.
3. Restart `npm run dev`.
   
## Live demo
[CampusSwap - Live Website](https://campusswap-silk.vercel.app)

