import React, { useState, useRef } from 'react'
import api from '../lib/axios'
import toast from 'react-hot-toast'
import { FileText, Upload } from 'lucide-react'

// const API = import.meta.env.VITE_API_URL

export default function ReviewResume() {
  const [file, setFile] = useState(null)
  const inputRef = useRef()

  function onFileChange(e) {
    const f = e.target.files[0]
    if (!f) return
    const ok = /\.(pdf|docx|txt)$/i.test(f.name)
    if (!ok) return toast.error('Please upload a PDF, DOCX or TXT file')
    if (f.size > 5 * 1024 * 1024) return toast.error('File is too large (max 5 MB)')
    setFile(f)
    setReview(null)
  }
  const [review, setReview] = useState(null)
  const [loading, setLoading] = useState(false)

  async function reviewResume() {
    if (!file) return toast.error('Please upload your resume')
    setLoading(true)
    const formData = new FormData()
    formData.append('resume', file)
    try {
      const res = await api.post(`/api/resume`, formData)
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
        <p className="page-subtitle">Upload your resume (PDF, DOCX or TXT) and get an ATS score with actionable feedback.</p>
      </div>
      <div className="two-col">
        <div className="card">
          <div className="card-title">Upload Your Resume</div>
          <div className="file-upload-area" onClick={() => inputRef.current.click()}>
            <Upload size={32} style={{color:'var(--muted)',margin:'0 auto'}}/>
            {file
              ? <p><strong>{file.name}</strong> ({Math.round(file.size / 1024)} KB) — click to change</p>
              : <p>Click to upload PDF, DOCX or TXT (max 5 MB)</p>
            }
          </div>
          <input ref={inputRef} type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" style={{display:'none'}} onChange={onFileChange} />
          <button className="btn btn-primary" style={{marginTop:'16px'}} onClick={reviewResume} disabled={loading}>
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
            <div className="result-placeholder"><FileText size={40} /><p>Upload your resume and click "Review Resume" to see your ATS score</p></div>
          )}
        </div>
      </div>
    </div>
  )
}