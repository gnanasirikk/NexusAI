import React, { useEffect, useState } from 'react'
import api from '../lib/axios'

// const API = import.meta.env.VITE_API_URL

const typeLabel = {
  article: { label: 'Article', color: '#6c47ff' },
  image: { label: 'Image', color: '#00d4aa' },
  'blog-titles': { label: 'Blog Titles', color: '#ffa502' },
  resume: { label: 'Resume', color: '#ff4757' },
  'remove-bg': { label: 'BG Removed', color: '#2ed573' },
  'remove-object': { label: 'Obj Removed', color: '#1e90ff' },
}

export default function Dashboard() {
  const [data, setData] = useState(null)

  useEffect(() => {
    api.get(`/api/dashboard`).then(res => setData(res.data)).catch(() => setData({ credits: 0, totalCreations: 0, recentCreations: [], error: true }))
  }, [])

  if (!data) return <div className="page-header"><p style={{color:'var(--muted)'}}>Loading...</p></div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's your activity overview.</p>
      </div>
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-icon">⚡</div>
          <div className="stat-value">{data.credits}</div>
          <div className="stat-label">Credits Remaining</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✦</div>
          <div className="stat-value">{data.totalCreations}</div>
          <div className="stat-label">Total Creations</div>
        </div>
      </div>
      <div className="card">
        <div className="card-title">Recent Creations</div>
        {data.recentCreations.length === 0
          ? <p style={{color:'var(--muted)',fontSize:'14px'}}>No creations yet. Start by generating something! ✦</p>
          : <div className="creation-list">
              {data.recentCreations.map(c => (
                <div className="creation-item" key={c.id}>
                  <div className="creation-info">
                    <p>{c.prompt}</p>
                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                  <span className="badge" style={{ background: typeLabel[c.type]?.color + '22', color: typeLabel[c.type]?.color }}>
                    {typeLabel[c.type]?.label || c.type}
                  </span>
                </div>
              ))}
            </div>
        }
      </div>
    </div>
  )
}