import React, { useState } from 'react'
import api from '../lib/axios'
import toast from 'react-hot-toast'
import { FileText } from 'lucide-react'

// const API = import.meta.env.VITE_API_URL

export default function ReviewResume() {
  const [resumeText, setResumeText] = useState('')
  const [review, setReview] = useState(null)
  const [loading, setLoading] = useState(false)

  async function reviewResume() {
    if (!resumeText.trim()) return toast.error('Please paste your resume text')
    setLoading(true)
    try {
      const res = await api.post(`/api/resume`, { resumeText })
      setReview(res.data.review)
      toast.success('Resume reviewed! (1 credit used)')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Review failed')
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">✦ Review Resume</h1>
        <p className="page-subtitle">Paste your resume and get an ATS score with actionable feedback.</p>
      </div>
      <div className="two-col">
        <div className="card">
          <div className="card-title">Paste Your Resume</div>
          <div className="form-group">
            <label className="form-label">Resume Text</label>
            <textarea placeholder="Paste your full resume text here..." value={resumeText} onChange={e => setResumeText(e.target.value)} rows={12} />
          </div>
          <button className="btn btn-primary" onClick={reviewResume} disabled={loading}>
            {loading ? <><div className="spinner" /> Analyzing...</> : '✦ Review Resume'}
          </button>
        </div>
        <div className="card">
          <div className="card-title">ATS Analysis</div>
          {review ? (
            <div>
              <div className="score-circle" style={{'--score-pct': `${review.atsScore * 3.6}deg`}}>
  <span style={{
    position: 'relative',
    zIndex: 1,
    fontSize: '22px',
    fontWeight: '800',
    color: 'var(--primary)',
    fontFamily: 'Syne, sans-serif'
  }}>
    {review.atsScore}
  </span>
</div>
              <p style={{textAlign:'center',fontSize:'13px',color:'var(--muted)',marginBottom:'16px'}}>{review.overallFeedback}</p>
              <div className="review-section">
                <h4>✦ Strengths</h4>
                <ul className="review-list">{review.strengths?.map((s,i) => <li key={i}><span>✓</span>{s}</li>)}</ul>
              </div>
              <div className="review-section" style={{marginTop:'12px'}}>
                <h4>✦ Improvements</h4>
                <ul className="review-list">{review.improvements?.map((s,i) => <li key={i}><span>→</span>{s}</li>)}</ul>
              </div>
              <div className="review-section" style={{marginTop:'12px'}}>
                <h4>✦ Add These Keywords</h4>
                <div className="style-chips">{review.keywordSuggestions?.map((k,i) => <span className="chip" key={i}>{k}</span>)}</div>
              </div>
            </div>
          ) : (
            <div className="result-placeholder"><FileText size={40} /><p>Paste your resume and click "Review Resume" to see your ATS score</p></div>
          )}
        </div>
      </div>
    </div>
  )
}