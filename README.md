# ✦ NexusAI — Your AI Creative Studio

A full-stack AI SaaS platform with 6 powerful AI-powered features, a credits system, Razorpay payments, and a community image gallery.

---

## 🚀 Features

- **Write Article** — Generate full SEO-ready articles on any topic using Llama 3.3 70B
- **Blog Titles** — Get 10 catchy blog titles for any topic instantly
- **Generate Images** — Turn text prompts into stunning images with 8 style options
- **Remove Background** — Upload any image and get a clean transparent background
- **Remove Object** — Describe what to remove and AI erases it from your image
- **Review Resume** — Get your ATS score, strengths, and actionable improvements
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
- Next.js 14 App Router
- Prisma ORM
- PostgreSQL on Neon
- Clerk Next.js

**Infrastructure**
- Cloudinary — image storage and AI object removal
- Razorpay — payment gateway
- Neon — serverless PostgreSQL

---

## 🤖 AI APIs Used

**Groq — Article Writing**
- Model: `llama-3.3-70b-versatile`
- Used for generating full-length SEO articles on any topic
- Free tier with generous rate limits

**Mistral AI — Blog Titles**
- Model: `mistral-small-latest`
- Used for generating 10 catchy blog titles per topic
- Fast inference on free tier

**Pollinations AI — Image Generation**
- Model: FLUX
- Completely free, no API key required
- Generates images from text prompts in multiple styles

**remove.bg — Background Removal**
- Dedicated background removal API
- 50 free images per month on free tier
- Returns clean PNG with transparent background

**Cloudinary AI — Object Removal**
- Uses Cloudinary's Generative Remove feature
- Removes specific objects from images and fills naturally
- Included in Cloudinary free tier

**Cohere — Resume Review**
- Model: `command-a-03-2025`
- Analyzes resume text and returns ATS score, strengths, improvements and keyword suggestions
- Free trial available

---

## 💳 Credits System

Every new user gets 10 free credits on signup. Each AI feature costs 1 credit per use. Users can upgrade to Premium for ₹499 one-time to get 100 credits.

---

