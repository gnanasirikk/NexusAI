import React, { useState } from 'react'
import api from '../lib/axios'
import toast from 'react-hot-toast'
import { ImagePlus, Download } from 'lucide-react'

// const API = import.meta.env.VITE_API_URL
const styles = ['Realistic', 'Ghibli style', 'Anime style', 'Cartoon style', 'Fantasy style', '3D style', 'Portrait style', 'Watercolor']

export default function GenerateImages() {
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('Realistic')
  const [isPublic, setIsPublic] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [loading, setLoading] = useState(false)

  async function generate() {
    if (!prompt.trim()) return toast.error('Please describe your image')
    setLoading(true)
    try {
      const res = await api.post(`/api/image/generate`, { prompt, style, isPublic })
      setImageUrl(res.data.imageUrl)
      toast.success('Image generated! (1 credit used)')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Generation failed')
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">✦ Generate Images</h1>
        <p className="page-subtitle">Describe your image and pick a style.</p>
      </div>
      <div className="two-col">
        <div className="card">
          <div className="card-title">Image Settings</div>
          <div className="form-group">
            <label className="form-label">Describe Your Image</label>
            <textarea placeholder="e.g. a boy playing with a cat on the street" value={prompt} onChange={e => setPrompt(e.target.value)} rows={4} />
          </div>
          <div className="form-group">
            <label className="form-label">Style</label>
            <div className="style-chips">
              {styles.map(s => (
                <button key={s} className={`chip ${style === s ? 'selected' : ''}`} onClick={() => setStyle(s)}>{s}</button>
              ))}
            </div>
          </div>
          <div className="toggle-row">
            <label className="toggle">
              <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} />
              <span className="toggle-slider" />
            </label>
            <span className="toggle-label">Make this image Public</span>
          </div>
          <button className="btn btn-primary" onClick={generate} disabled={loading}>
            {loading ? <><div className="spinner" /> Generating...</> : '✦ Generate Image'}
          </button>
        </div>
        <div className="card">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
            <div className="card-title" style={{marginBottom:0}}>Generated Image</div>
            {imageUrl && (
              <a href={imageUrl} download className="btn btn-outline" style={{padding:'6px 12px',fontSize:'12px',textDecoration:'none'}}>
                <Download size={14} /> Download
              </a>
            )}
          </div>
          {imageUrl
            ? <img className="result-image" src={imageUrl} alt="Generated" />
            : <div className="result-placeholder"><ImagePlus size={40} /><p>Your image will appear here</p></div>
          }
        </div>
      </div>
    </div>
  )
}