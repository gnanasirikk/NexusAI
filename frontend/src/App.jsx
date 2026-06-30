import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { SignIn, SignUp, SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react'
import { dark } from '@clerk/themes'
import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import WriteArticle from './pages/WriteArticle'
import BlogTitles from './pages/BlogTitles'
import GenerateImages from './pages/GenerateImages'
import RemoveBackground from './pages/RemoveBackground'
import RemoveObject from './pages/RemoveObject'
import ReviewResume from './pages/ReviewResume'
import Community from './pages/Community'
import Pricing from './pages/Pricing'
import Layout from './components/Layout'
import Billing from './pages/Billing'

const authPageStyle = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: '#0f0f14'
}

const clerkAppearance = {
  baseTheme: dark,
  variables: {
    colorPrimary: '#6366f1',
    colorBackground: '#1a1a24',
    colorText: '#f1f1f6',
    colorInputBackground: '#23232f',
    colorInputText: '#f1f1f6',
  },
}

function ProtectedRoute({ children }) {
  return (
    <>
      <SignedIn>{children}</SignedIn>
      <SignedOut><RedirectToSignIn /></SignedOut>
    </>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/sign-in/*" element={
        <div style={authPageStyle}>
          <SignIn routing="path" path="/sign-in" appearance={clerkAppearance} />
        </div>
      } />
      <Route path="/sign-up/*" element={
        <div style={authPageStyle}>
          <SignUp routing="path" path="/sign-up" appearance={clerkAppearance} />
        </div>
      } />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/write-article" element={<WriteArticle />} />
        <Route path="/blog-titles" element={<BlogTitles />} />
        <Route path="/generate-images" element={<GenerateImages />} />
        <Route path="/remove-background" element={<RemoveBackground />} />
        <Route path="/remove-object" element={<RemoveObject />} />
        <Route path="/review-resume" element={<ReviewResume />} />
        <Route path="/community" element={<Community />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/billing" element={<Billing />} />
      </Route>
    </Routes>
  )
}