import React, { useEffect, useState } from 'react'
import api from '../lib/axios'
import { useUser } from '@clerk/clerk-react'
import toast from 'react-hot-toast'
import { Heart, Download, Copy } from 'lucide-react'

// const API = import.meta.env.VITE_API_URL

export default function Community() {
  const { isSignedIn } = useUser()
  const [images, setImages] = useState([])
  const [liked, setLiked] = useState({})

  useEffect(() => {
    api.get('/api/community').then(res => {
      setImages(res.data.images)
      const l = {}
      res.data.images.forEach(img => { l[img.id] = !!img.likedByMe })
      setLiked(l)
    }).catch(() => toast.error('Could not load community images'))
  }, [])

  async function toggleLike(id) {
    if (!isSignedIn) return toast.error('Sign in to like images')
    try {
      const res = await api.post('/api/community/like', { creationId: id })
      setLiked(prev => ({ ...prev, [id]: res.data.liked }))
      setImages(prev => prev.map(img =>
        img.id === id
          ? { ...img, communityLikes: res.data.liked ? [...img.communityLikes, { id: 'temp' }] : img.communityLikes.slice(0, -1) }
          : img
      ))
    } catch (e) {
      toast.error('Failed to update like')
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">✦ Community</h1>
        <p className="page-subtitle">Images shared by the NexusAI community. Like, download, and reuse prompts.</p>
      </div>
      {images.length === 0
        ? <div className="card" style={{textAlign:'center',padding:'60px'}}><p style={{color:'var(--muted)'}}>No public images yet. Be the first to share one! ✦</p></div>
        : <div className="community-grid">
            {images.map(img => (
              <div className="community-card" key={img.id}>
                <img src={img.resultUrl} alt={img.prompt} />
                <div className="community-card-footer">
                  <p className="community-card-prompt">"{img.prompt}" • {img.style}</p>
                  <div className="community-card-actions">
                    <button className={`like-btn ${liked[img.id] ? 'liked' : ''}`} onClick={() => toggleLike(img.id)}>
                      <Heart size={12} fill={liked[img.id] ? 'currentColor' : 'none'} /> {img.communityLikes.length}
                    </button>
                    <button className="like-btn" onClick={() => { navigator.clipboard.writeText(img.prompt); toast.success('Prompt copied!') }}>
                      <Copy size={12} /> Prompt
                    </button>
                    <a href={img.resultUrl} download className="like-btn" style={{textDecoration:'none'}}><Download size={12} /></a>
                  </div>
                </div>
              </div>
            ))}
          </div>
      }
    </div>
  )
}