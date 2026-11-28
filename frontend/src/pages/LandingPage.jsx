import React from 'react'
import { useNavigate } from 'react-router-dom'
import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react'

const features = [
  { icon: '✦', title: 'Write Articles', desc: 'Generate full SEO-ready articles on any topic in seconds using GPT-OSS 120B on Groq.' },
  { icon: '✦', title: 'Blog Titles', desc: 'Get 10 catchy, clickable blog titles for any topic instantly.' },
  { icon: '✦', title: 'Generate Images', desc: 'Turn text prompts into stunning images with FLUX.1 on Cloudflare AI. 8 style options.' },
  { icon: '✦', title: 'Remove Background', desc: 'Upload any image and get a clean transparent background in one click.' },
  { icon: '✦', title: 'Remove Objects', desc: 'Describe what to remove and AI intelligently erases it from your image.' },
  { icon: '✦', title: 'Resume Review', desc: 'Upload your resume (PDF or DOCX) and get an ATS score, strengths, and improvements.' },
]

export default function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="landing-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <span>✦</span> NexusAI
        </div>
        <div className="landing-nav-actions">
          <SignedOut>
            <button className="btn-ghost" onClick={() => navigate('/sign-in')}>Sign In</button>
            <button className="btn-white" onClick={() => navigate('/sign-up')}>Get Started Free</button>
          </SignedOut>
          <SignedIn>
            <button className="btn-ghost" onClick={() => navigate('/dashboard')}>Dashboard</button>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-badge">✦ 10 free credits — no card required</div>
        <h1>Your AI Creative<br />Studio</h1>
        <p>Write articles, generate images, remove backgrounds, review resumes — all in one place.</p>
        <div className="hero-actions">
          <SignedOut>
            <button className="btn-hero-primary" onClick={() => navigate('/sign-up')}>Start for free →</button>
          </SignedOut>
          <SignedIn>
            <button className="btn-hero-primary" onClick={() => navigate('/dashboard')}>Go to Dashboard →</button>
          </SignedIn>
          <button className="btn-hero-outline" onClick={() => navigate('/community')}>See community</button>
        </div>
      </section>

      <section className="features-section">
        <h2>Everything you need</h2>
        <p>Six powerful AI tools, one seamless platform.</p>
        <div className="features-grid">
          {features.map(f => (
            <div className="feature-card" key={f.title}>
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-footer">© {new Date().getFullYear()} NexusAI - Built with ✦ and AI.</footer>
    </div>
  )
}