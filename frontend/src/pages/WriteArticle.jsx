import React, { useState } from 'react'
import api from '../lib/axios'
import toast from 'react-hot-toast'
import { PenLine, Copy } from 'lucide-react'

// const API = import.meta.env.VITE_API_URL

export default function WriteArticle() {
  const [topic, setTopic] = useState('')
  const [length, setLength] = useState('medium')
  const [article, setArticle] = useState('')
  const [loading, setLoading] = useState(false)

  async function generate() {
    if (!topic.trim()) return toast.error('Please enter a topic')
    setLoading(true)
    try {
      const res = await api.post(`/api/article`, { topic, length })
      setArticle(res.data.article)
      toast.success('Article generated! (1 credit used)')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Generation failed')
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">✦ Write Article</h1>
        <p className="page-subtitle">Give a topic and get a full article written by AI.</p>
      </div>
      <div className="two-col">
        <div className="card">
          <div className="card-title">Article Settings</div>
          <div className="form-group">
            <label className="form-label">Topic</label>
            <textarea placeholder="e.g. How to become a full stack developer" value={topic} onChange={e => setTopic(e.target.value)} rows={4} />
          </div>
          <div className="form-group">
            <label className="form-label">Length</label>
            <select value={length} onChange={e => setLength(e.target.value)}>
              <option value="short">Short (300–500 words)</option>
              <option value="medium">Medium (500–800 words)</option>
              <option value="long">Long (1000–1500 words)</option>
            </select>
          </div>
          <button className="btn btn-primary" onClick={generate} disabled={loading}>
            {loading ? <><div className="spinner" /> Generating...</> : '✦ Generate Article'}
          </button>
        </div>
        <div className="card">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
            <div className="card-title" style={{marginBottom:0}}>Generated Article</div>
            {article && (
              <button className="btn btn-outline" style={{padding:'6px 12px',fontSize:'12px'}}
                onClick={() => { navigator.clipboard.writeText(article); toast.success('Copied!') }}>
                <Copy size={14} /> Copy
              </button>
            )}
          </div>
          {article
            ? <div className="result-text">{article}</div>
            : <div className="result-placeholder"><PenLine size={40} /><p>Your article will appear here</p></div>
          }
        </div>
      </div>
    </div>
  )
}