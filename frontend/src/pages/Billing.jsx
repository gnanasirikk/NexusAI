import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/axios'
import { Zap, CreditCard } from 'lucide-react'

export default function Billing() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/api/payment/history')
      .then(res => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="page-loading">Loading billing details...</div>
  }

  return (
    <div className="billing-page">
      <h1>Billing</h1>

      <div className="billing-summary">
        <div className="billing-plan">
          <span className="billing-label">Current Plan</span>
          <span className="billing-plan-name">
            {data?.plan === 'premium' ? '⭐ Premium' : 'Free Plan'}
          </span>
        </div>
        <div className="billing-credits">
          <span className="billing-label">Credits Remaining</span>
          <span className="billing-credits-count">{data?.credits ?? 0}</span>
        </div>
        {data?.plan !== 'premium' && (
          <button className="upgrade-btn" onClick={() => navigate('/pricing')}>
            <Zap size={14} /> Upgrade to Premium
          </button>
        )}
      </div>

      <h2 className="billing-history-title">Payment History</h2>

      {(!data?.payments || data.payments.length === 0) ? (
        <p className="billing-empty">No payments yet.</p>
      ) : (
        <div className="billing-table">
          <div className="billing-table-header">
            <span>Order ID</span>
            <span>Amount</span>
            <span>Status</span>
            <span>Date</span>
          </div>
          {data.payments.map(p => (
            <div className="billing-table-row" key={p.id}>
              <span className="billing-order-id">
                <CreditCard size={14} /> {p.razorpayOrderId}
              </span>
              <span>₹{(p.amount / 100).toFixed(2)}</span>
              <span className={`billing-status billing-status-${p.status}`}>
                {p.status}
              </span>
              <span>{new Date(p.createdAt).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}