import React, { useState, useRef } from 'react'
import api from '../lib/axios'
import toast from 'react-hot-toast'
import { Scissors, Upload, Download } from 'lucide-react'

// const API = import.meta.env.VITE_API_URL

export default function RemoveObject() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [objectDesc, setObjectDesc] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef()

  function onFileChange(e) {
    const f = e.target.files[0]
    if (!f) return
    setFile(f); setPreview(URL.createObjectURL(f)); setResultUrl('')
  }

  async function removeObject() {
    if (!file) return toast.error('Please upload an image')
    if (!objectDesc.trim()) return toast.error('Please describe the object to remove')
    setLoading(true)
    const formData = new FormData()
    formData.append('image', file)
    formData.append('object', objectDesc)
    try {
      const res = await api.post(`/api/image/remove-object`, formData)
      setResultUrl(res.data.imageUrl)
      toast.success(`Removed: ${res.data.detectedAs || objectDesc} (1 credit used)`)
    } catch (e) {
      toast.error(e.response?.data?.error || 'Processing failed')
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">✦ Remove Object</h1>
        <p className="page-subtitle">Upload an image and describe what to remove.</p>
      </div>
      <div className="two-col">
        <div className="card">
          <div className="card-title">Settings</div>
          <div className="file-upload-area" onClick={() => inputRef.current.click()} style={{marginBottom:'16px'}}>
            {preview
              ? <img src={preview} style={{maxHeight:'200px',borderRadius:'8px',maxWidth:'100%'}} alt="Preview" />
              : <><Upload size={32} style={{color:'var(--muted)',margin:'0 auto'}}/><p>Click to upload image</p></>
            }
          </div>
          <input ref={inputRef} type="file" accept="image/*" style={{display:'none'}} onChange={onFileChange} />
          <div className="form-group">
            <label className="form-label">What to remove?</label>
            <input type="text" placeholder="e.g. glasses, the red car, people in the background" value={objectDesc} onChange={e => setObjectDesc(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={removeObject} disabled={loading}>
            {loading ? <><div className="spinner" /> Processing...</> : '✦ Remove Object'}
          </button>
        </div>
        <div className="card">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
            <div className="card-title" style={{marginBottom:0}}>Result</div>
            {resultUrl && (
              <a href={resultUrl} download className="btn btn-outline" style={{padding:'6px 12px',fontSize:'12px',textDecoration:'none'}}>
                <Download size={14} /> Download
              </a>
            )}
          </div>
          {resultUrl
            ? <img className="result-image" src={resultUrl} alt="Result" />
            : <div className="result-placeholder"><Scissors size={40} /><p>Upload an image and describe the object to remove</p></div>
          }
        </div>
      </div>
    </div>
  )
}