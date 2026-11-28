# ✦ NexusAI — Your AI Creative Studio

A full-stack AI SaaS platform with 6 powerful AI-powered features, a credits system, Razorpay payments, and a community image gallery.

---

## 🚀 Features

- **Write Article** — Generate full SEO-ready articles on any topic using GPT-OSS 120B
- **Blog Titles** — Get 10 catchy blog titles for any topic instantly
- **Generate Images** — Turn text prompts into stunning images with 8 style options
- **Remove Background** — Upload any image and get a clean transparent background
- **Remove Object** — Describe what to remove and AI erases it from your image
- **Review Resume** — Upload a PDF/DOCX resume and get your ATS score, strengths, and actionable improvements
- **Community** — Share generated images publicly, like and copy prompts
- **Premium Plan** — Buy 100 credits via Razorpay for ₹499

---

## 🛠️ Tech Stack

**Frontend**
- React + Vite
- React Router DOM
- Clerk React
- Axios
- Lucide React
- React Hot Toast

**Backend**
- Next.js 14 App Router (API routes)
- Prisma ORM
- PostgreSQL on Neon
- Clerk Next.js

**Infrastructure**
- Cloudinary — image storage and AI object removal
- Razorpay — payment gateway
- Neon — serverless PostgreSQL

---

## 🤖 AI APIs Used

**Groq — Article Writing & Blog Titles**
- Model: `openai/gpt-oss-120b`
- Generates full-length SEO articles and 10 catchy blog titles per topic
- Very fast inference on Groq's LPU hardware

**Cloudflare Workers AI — Image Generation**
- Model: FLUX.1 [schnell] (`@cf/black-forest-labs/flux-1-schnell`)
- Generates images from text prompts in 8 styles
- Pollinations AI is used as an automatic fallback

**remove.bg — Background Removal**
- Dedicated background removal API
- Returns a clean PNG with a transparent background

**Cloudinary AI — Object Removal**
- Uses Cloudinary's Generative Remove feature
- The user's description is first normalised by Groq (e.g. "specs" → "eyeglasses") so the vision model recognises it
- Removes every matching object and fills the area naturally

**Cohere — Resume Review**
- Model: `command-a-03-2025`
- Users upload a PDF, DOCX or TXT resume; text is extracted server-side (`unpdf`, `mammoth`)
- Returns an ATS score, strengths, improvements and keyword suggestions

---

## 💳 Credits System

Every new user gets 10 free credits on signup. Each AI feature costs 1 credit per use. Users can upgrade to Premium for ₹499 one-time to get 100 credits.

Failed AI requests are automatically refunded, so users are never charged for errors.

---

## 🌐 Live Demo

- App: https://nexus-ai-qm55.vercel.app
- API: https://nexus-ai-mjnx-ebon.vercel.app

---

## ⚙️ Run Locally

```bash
# Backend (Next.js API) — http://localhost:3000
cd backend
npm install
npx prisma generate
npm run dev

# Frontend (React + Vite) — http://localhost:5173
cd frontend
npm install
npm run dev
```

Required backend env vars: `DATABASE_URL`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `GROQ_API_KEY`, `COHERE_API_KEY`, `REMOVEBG_API_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.

Required frontend env vars: `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_API_URL`, `VITE_RAZORPAY_KEY_ID`.
