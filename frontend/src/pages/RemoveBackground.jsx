import React, { useState, useRef } from 'react'
import api from '../lib/axios'
import toast from 'react-hot-toast'
import { Eraser, Upload, Download } from 'lucide-react'

// const API = import.meta.env.VITE_API_URL

export default function RemoveBackground() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef()

  function onFileChange(e) {
    const f = e.target.files[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResultUrl('')
  }

  async function removeBackground() {
    if (!file) return toast.error('Please upload an image')
    setLoading(true)
    const formData = new FormData()
    formData.append('image', file)
    try {
      const res = await api.post(`/api/image/remove-bg`, formData)
      setResultUrl(res.data.imageUrl)
      toast.success('Background removed! (1 credit used)')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Processing failed')
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">✦ Remove Background</h1>
        <p className="page-subtitle">Upload an image and get a clean transparent background.</p>
      </div>
      <div className="two-col">
        <div className="card">
          <div className="card-title">Upload Image</div>
          <div className="file-upload-area" onClick={() => inputRef.current.click()}>
            {preview
              ? <img src={preview} style={{maxHeight:'200px',borderRadius:'8px',maxWidth:'100%'}} alt="Preview" />
              : <><Upload size={32} style={{color:'var(--muted)',margin:'0 auto'}}/><p>Click to upload JPG, PNG or other formats</p></>
            }
          </div>
          <input ref={inputRef} type="file" accept="image/*" style={{display:'none'}} onChange={onFileChange} />
          <button className="btn btn-primary" style={{marginTop:'16px'}} onClick={removeBackground} disabled={loading}>
            {loading ? <><div className="spinner" /> Processing...</> : '✦ Remove Background'}
          </button>
        </div>
        <div className="card">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
            <div className="card-title" style={{marginBottom:0}}>Processed Image</div>
            {resultUrl && (
              <a href={resultUrl} download className="btn btn-outline" style={{padding:'6px 12px',fontSize:'12px',textDecoration:'none'}}>
                <Download size={14} /> Download PNG
              </a>
            )}
          </div>
          {resultUrl
            ? <img className="result-image" src={resultUrl} alt="Result" style={{background:'repeating-conic-gradient(#e0e0e0 0% 25%, white 0% 50%) 0 0 / 20px 20px'}} />
            : <div className="result-placeholder"><Eraser size={40} /><p>Upload an image and click "Remove Background" to get started</p></div>
          }
        </div>
      </div>
    </div>
  )
}