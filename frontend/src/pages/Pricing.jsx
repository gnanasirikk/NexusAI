import React, { useEffect, useState } from 'react'
import api from '../lib/axios'
import toast from 'react-hot-toast'
import { useUser } from '@clerk/clerk-react'

// const API = import.meta.env.VITE_API_URL
const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID

export default function Pricing() {
  const { user } = useUser()
  const [loading, setLoading] = useState(false)
  const [plan, setPlan] = useState('free')

  useEffect(() => {
    api.get('/api/user').then(res => setPlan(res.data.plan)).catch(() => {})
  }, [])

  async function handleUpgrade() {
    setLoading(true)
    try {
      const res = await api.post(`/api/payment/order`)
      const { orderId, amount } = res.data
      const options = {
        key: RAZORPAY_KEY,
        amount,
        currency: 'INR',
        name: 'NexusAI',
        description: 'Premium Plan — 100 Credits',
        order_id: orderId,
        handler: async function (response) {
          try {
            await api.post(`/api/payment/verify`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            toast.success('🎉 Welcome to Premium! 100 credits added.')
            setTimeout(() => window.location.href = '/dashboard', 1500)
          } catch {
            toast.error('Payment verification failed')
          }
        },
        prefill: { name: user?.fullName, email: user?.emailAddresses?.[0]?.emailAddress },
        theme: { color: '#6c47ff' },
      }
      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch (e) {
      toast.error('Could not initiate payment')
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">⚡ Pricing</h1>
        <p className="page-subtitle">Simple, transparent pricing. Start free, upgrade when you need more.</p>
      </div>
      <div className="pricing-grid">
        <div className="pricing-card">
          <p style={{fontSize:'13px',color:'var(--muted)',marginBottom:'8px',fontWeight:'600'}}>FREE</p>
          <div className="price-amount">₹0</div>
          <p className="price-period">forever</p>
          <ul className="price-features">
            <li>✓ 10 credits on signup</li>
            <li>✓ All 6 AI features</li>
            <li>✓ Community access</li>
            <li>✓ Download images</li>
          </ul>
          <button className="btn btn-outline" style={{width:'100%',justifyContent:'center'}} disabled>{plan === 'free' ? 'Current Plan' : 'Free Plan'}</button>
        </div>
        <div className="pricing-card featured">
          <p style={{fontSize:'13px',color:'var(--primary)',marginBottom:'8px',fontWeight:'700'}}>PREMIUM</p>
          <div className="price-amount">₹499</div>
          <p className="price-period">one-time payment</p>
          <ul className="price-features">
            <li>⚡ 100 credits</li>
            <li>✓ All 6 AI features</li>
            <li>✓ Priority generation</li>
            <li>✓ Community sharing</li>
            <li>✓ Download all images</li>
          </ul>
          <button className="btn btn-primary" onClick={handleUpgrade} disabled={loading}>
            {loading ? <><div className="spinner" /> Processing...</> : plan === 'premium' ? '⚡ Buy 100 More Credits' : '⚡ Upgrade Now'}
          </button>
        </div>
      </div>
    </div>
  )
}