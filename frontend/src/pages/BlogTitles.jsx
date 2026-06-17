import React, { useState } from 'react'
import api from '../lib/axios'
import toast from 'react-hot-toast'
import { Hash, Copy } from 'lucide-react'

// const API = import.meta.env.VITE_API_URL

export default function BlogTitles() {
  const [topic, setTopic] = useState('')
  const [titles, setTitles] = useState([])
  const [loading, setLoading] = useState(false)

  async function generate() {
    if (!topic.trim()) return toast.error('Please enter a topic')
    setLoading(true)
    try {
      const res = await api.post(`/api/blog-titles`, { topic })
      setTitles(res.data.titles)
      toast.success('Titles generated! (1 credit used)')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Generation failed')
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">✦ Blog Titles</h1>
        <p className="page-subtitle">Generate 10 catchy blog titles for any topic.</p>
      </div>
      <div className="two-col">
        <div className="card">
          <div className="card-title">Enter Your Topic</div>
          <div className="form-group">
            <label className="form-label">Topic</label>
            <textarea placeholder="e.g. Productivity tips for developers" value={topic} onChange={e => setTopic(e.target.value)} rows={4} />
          </div>
          <button className="btn btn-primary" onClick={generate} disabled={loading}>
            {loading ? <><div className="spinner" /> Generating...</> : '✦ Generate Titles'}
          </button>
        </div>
        <div className="card">
          <div className="card-title">Generated Titles</div>
          {titles.length > 0
            ? <div className="titles-list">
                {titles.map((t, i) => (
                  <div className="title-item" key={i}>
                    <span>{t}</span>
                    <button className="copy-btn" onClick={() => { navigator.clipboard.writeText(t); toast.success('Copied!') }}>
                      <Copy size={14} />
                    </button>
                  </div>
                ))}
              </div>
            : <div className="result-placeholder"><Hash size={40} /><p>Your 10 titles will appear here</p></div>
          }
        </div>
      </div>
    </div>
  )
}