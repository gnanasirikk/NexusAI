import React, { useEffect, useState } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { UserButton, useUser } from '@clerk/clerk-react'
import { LayoutDashboard, PenLine, Hash, ImagePlus, Eraser, Scissors, FileText, Users, Zap, Sun, Moon, CreditCard, Menu, X } from 'lucide-react'
import api from '../lib/axios'

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/write-article', icon: PenLine, label: 'Write Article' },
  { path: '/blog-titles', icon: Hash, label: 'Blog Titles' },
  { path: '/generate-images', icon: ImagePlus, label: 'Generate Images' },
  { path: '/remove-background', icon: Eraser, label: 'Remove Background' },
  { path: '/remove-object', icon: Scissors, label: 'Remove Object' },
  { path: '/review-resume', icon: FileText, label: 'Review Resume' },
  { path: '/community', icon: Users, label: 'Community' },
  { path: '/billing', icon: CreditCard, label: 'Billing' },
]

export default function Layout() {
  const { user } = useUser()
  const [credits, setCredits] = useState(null)
  const [plan, setPlan] = useState('free')
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  // Refresh credits whenever the page changes, so the sidebar stays accurate after using a tool
  useEffect(() => {
    api.get('/api/user').then(res => {
      setCredits(res.data.credits)
      setPlan(res.data.plan)
    }).catch(() => {})
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <div className="layout">
      <header className="mobile-topbar">
        <button className="mobile-menu-btn" onClick={() => setMenuOpen(o => !o)} aria-label="Toggle menu">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <span className="logo-text" onClick={() => navigate('/')}>✦ NexusAI</span>
        <span className="mobile-credits">{credits ?? '...'} credits</span>
      </header>
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
  <span className="logo-icon">✦</span>
  <span className="logo-text">NexusAI</span>
</div>

    

        <div className="sidebar-user">
          <UserButton />
          <div>
            <p className="user-name">{user?.firstName}</p>
            <p className="user-plan">{plan === 'premium' ? '⭐ Premium' : 'Free Plan'}</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(({ path, icon: Icon, label }) => (
            <NavLink key={path} to={path} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={17} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="theme-toggle" onClick={() => setDark(d => !d)}>
            <span>{dark ? 'Dark Mode' : 'Light Mode'}</span>
            <div className={`theme-toggle-btn ${dark ? 'dark' : ''}`}>
              <div className="theme-toggle-knob" />
            </div>
          </div>

          <div className="sidebar-credits">
            <div className="credits-bar">
              <span>Credits</span>
              <span className="credits-count">{credits ?? '...'}</span>
            </div>
            <div className="credits-track">
              <div className="credits-fill" style={{ width: `${Math.min(((credits ?? 0) / (plan === 'premium' ? 100 : 10)) * 100, 100)}%` }} />
            </div>
            {plan === 'free' && (
              <button className="upgrade-btn" onClick={() => navigate('/pricing')}>
                <Zap size={13} /> Upgrade to Premium
              </button>
            )}
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}