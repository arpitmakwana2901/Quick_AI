import React, { useEffect, useState, useCallback } from 'react'
import { useUser } from '@clerk/clerk-react'
import { Heart, Images, RefreshCw, Loader2, Sparkles, TrendingUp } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'

const BASE = 'http://localhost:3000'

const Community = () => {
  const [creations, setCreations] = useState([])
  const [loading, setLoading] = useState(true)
  const [likeLoading, setLikeLoading] = useState({})
  const [refreshing, setRefreshing] = useState(false)
  const { user } = useUser()

  const fetchCreations = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    try {
      const { data } = await axios.get(`${BASE}/api/image/all`)
      if (data.success) setCreations(data.images)
    } catch {
      toast.error('Images load karvama error avyo')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    if (user) fetchCreations()
  }, [user, fetchCreations])

  const handleLike = async (imageId) => {
    if (!user) { toast.error('Like karva login karo!'); return }
    if (likeLoading[imageId]) return

    // Optimistic UI update
    setCreations(prev => prev.map(img => {
      if (img._id !== imageId) return img
      const alreadyLiked = img.likes?.includes(user.id)
      return {
        ...img,
        likes: alreadyLiked
          ? img.likes.filter(id => id !== user.id)
          : [...(img.likes || []), user.id]
      }
    }))

    setLikeLoading(prev => ({ ...prev, [imageId]: true }))
    try {
      const { data } = await axios.post(`${BASE}/api/image/like/${imageId}`, {
        userId: user.id,
      })
      if (data.success) {
        // Sync with server response
        setCreations(prev => prev.map(img =>
          img._id === imageId ? { ...img, likes: data.likes } : img
        ))
      }
    } catch {
      // Revert optimistic update on error
      fetchCreations()
      toast.error('Like karvama error avyo')
    } finally {
      setLikeLoading(prev => ({ ...prev, [imageId]: false }))
    }
  }

  const totalLikes = creations.reduce((sum, c) => sum + (c.likes?.length || 0), 0)

  return (
    <div className='flex-1 h-full flex flex-col overflow-hidden'>

      {/* Header */}
      <div className='px-6 pt-6 pb-4 flex items-center justify-between flex-shrink-0'>
        <div>
          <div className='flex items-center gap-2'>
            <Sparkles className='w-5 h-5 text-purple-500' />
            <h1 className='text-xl font-semibold text-slate-700'>Community Creations</h1>
          </div>
          <p className='text-xs text-gray-400 mt-0.5'>Premium users ni AI-generated images</p>
        </div>

        <div className='flex items-center gap-3'>
          {/* Stats */}
          <div className='hidden sm:flex items-center gap-4 text-xs text-gray-400 bg-white border border-gray-200 rounded-xl px-4 py-2'>
            <div className='flex items-center gap-1.5'>
              <Images className='w-3.5 h-3.5 text-purple-400' />
              <span><span className='font-semibold text-gray-600'>{creations.length}</span> images</span>
            </div>
            <div className='w-px h-4 bg-gray-200' />
            <div className='flex items-center gap-1.5'>
              <TrendingUp className='w-3.5 h-3.5 text-red-400' />
              <span><span className='font-semibold text-gray-600'>{totalLikes}</span> likes</span>
            </div>
          </div>

          {/* Refresh */}
          <button
            onClick={() => fetchCreations(true)}
            disabled={refreshing}
            className='flex items-center gap-1.5 text-xs text-gray-500 hover:text-purple-600 border border-gray-200 hover:border-purple-300 bg-white px-3 py-2 rounded-xl transition disabled:opacity-50'
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Content */}
      <div className='flex-1 overflow-y-auto px-6 pb-6'>

        {/* Loading state */}
        {loading && (
          <div className='flex flex-col items-center justify-center h-64 gap-4'>
            <Loader2 className='w-10 h-10 text-purple-400 animate-spin' />
            <p className='text-sm text-gray-400'>Community images load thai rahi che...</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && creations.length === 0 && (
          <div className='flex flex-col items-center justify-center h-64 gap-4 text-gray-400'>
            <div className='w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-dashed border-purple-200 flex items-center justify-center'>
              <Images className='w-9 h-9 text-purple-300' />
            </div>
            <div className='text-center'>
              <p className='text-sm font-medium text-gray-500'>Haju koi image publish nathi thayee</p>
              <p className='text-xs text-gray-400 mt-1'>Generate Images maa jao ane "Make Public" toggle on karine image banao</p>
            </div>
          </div>
        )}

        {/* Masonry Grid */}
        {!loading && creations.length > 0 && (
          <div className='columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3'>
            {creations.map((creation) => {
              const isLiked = creation.likes?.includes(user?.id)
              const likesCount = creation.likes?.length || 0

              return (
                <div
                  key={creation._id}
                  className='break-inside-avoid group relative rounded-xl overflow-hidden bg-gray-100 cursor-pointer shadow-sm hover:shadow-md transition-shadow duration-200'
                >
                  {/* Image */}
                  <img
                    src={creation.imageUrl}
                    alt={creation.prompt}
                    className='w-full object-cover block'
                    loading='lazy'
                    onError={(e) => { e.target.style.display = 'none' }}
                  />

                  {/* Hover overlay */}
                  <div className='absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-3'>

                    {/* Style badge top */}
                    <div className='flex justify-end'>
                      <span className='text-[10px] bg-white/20 backdrop-blur-sm text-white px-2 py-0.5 rounded-full border border-white/30'>
                        {creation.style}
                      </span>
                    </div>

                    {/* Bottom — prompt + like */}
                    <div className='flex items-end justify-between gap-2'>
                      <div className='flex-1 min-w-0'>
                        {creation.userName && creation.userName !== 'User' && (
                          <p className='text-[10px] text-white/70 mb-0.5 truncate'>by {creation.userName}</p>
                        )}
                        <p className='text-xs text-white leading-snug line-clamp-3'>{creation.prompt}</p>
                      </div>

                      {/* Like button */}
                      <button
                        onClick={(e) => { e.stopPropagation(); handleLike(creation._id) }}
                        disabled={likeLoading[creation._id]}
                        className='flex flex-col items-center gap-0.5 flex-shrink-0 group/heart'
                      >
                        <Heart
                          className={`w-5 h-5 transition-all duration-200 group-hover/heart:scale-125
                            ${isLiked
                              ? 'fill-red-500 text-red-400'
                              : 'text-white hover:fill-red-400 hover:text-red-400'
                            }
                            ${likeLoading[creation._id] ? 'opacity-50' : ''}`}
                        />
                        <span className='text-[10px] text-white font-medium'>{likesCount}</span>
                      </button>
                    </div>
                  </div>

                  {/* Always visible like count bottom right (not hovered) */}
                  <div className='absolute bottom-2 right-2 group-hover:opacity-0 transition-opacity duration-200'>
                    <div className='flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2 py-1'>
                      <Heart className={`w-3 h-3 ${isLiked ? 'fill-red-500 text-red-400' : 'text-white'}`} />
                      <span className='text-[10px] text-white font-medium'>{likesCount}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default Community