import { Image, Sparkles, Loader2, Download } from 'lucide-react'
import React, { useState } from 'react'
import { useAuth, useUser } from '@clerk/clerk-react'
import toast from 'react-hot-toast'
import axios from 'axios'

const GenerateImages = () => {

  const imageStyle = ['Realistic', 'Ghibli style', 'Anime style', 'Cartoon style', 'Fantasy style', 'Realistic style', '3D style', 'Portrait style']

  const [selectedStyle, setSelectedStyle] = useState('Realistic')
  const [input, setInput] = useState('')
  const [publish, setPublish] = useState(false)
  const [loading, setLoading] = useState(false)
  const [generatedImage, setGeneratedImage] = useState(null)

  const { has, userId } = useAuth()
  const { user } = useUser()
  const isPremium = has({ plan: 'premium' })

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    if (!isPremium) {
      toast.error('★ Image generate કરવા માટે Premium plan જોઈએ!')
      return
    }

    if (!input.trim()) {
      toast.error('Please describe your image first!')
      return
    }

    setLoading(true)
    setGeneratedImage(null)

    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/image/generate`,
        {
          prompt: input.trim(),
          style: selectedStyle,
          publish,
          userId: userId || 'anonymous',
          userName: user?.fullName || user?.firstName || 'User',
        }
      )

      if (data.success) {
        setGeneratedImage(data.image)
        toast.success('Image generate થઈ ગઈ! 🎉')
      } else {
        toast.error(data.message || 'Something went wrong.')
      }

    } catch (error) {
      console.error('API Error:', error)
      toast.error('Server સાથે connect થઈ શક્યા નહીં.')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (!generatedImage?.imageUrl) return
    const a = document.createElement('a')
    a.href = generatedImage.imageUrl
    a.download = `quickai-image-${Date.now()}.jpg`
    a.target = '_blank'
    a.click()
  }

  return (
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700'>

      {/* left col */}
      <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200'>
        <div className='flex items-center gap-3'>
          <Sparkles className='w-6 text-[#00AD25]' />
          <h1 className='text-xl font-semibold'>AI Image Generator</h1>
        </div>

        {/* Premium badge if not premium */}
        {!isPremium && (
          <div className='mt-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2'>
            <p className='text-xs text-amber-700 font-medium'>★ Premium feature — Generate image કરવા Upgrade કરો</p>
          </div>
        )}

        <p className='mt-6 text-sm font-medium'>Describe Your Image</p>

        <textarea
          onChange={(e) => setInput(e.target.value)}
          value={input}
          rows={4}
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300 focus:border-green-400 transition'
          placeholder='Describe what you want to see in the image...'
          disabled={loading}
        />

        <p className='mt-4 text-sm font-medium'>Style</p>

        <div className='mt-3 flex gap-3 flex-wrap sm:max-w-9/11'>
          {imageStyle.map((item) => (
            <span
              onClick={() => !loading && setSelectedStyle(item)}
              className={`text-xs px-4 py-1 border rounded-full cursor-pointer transition ${selectedStyle === item
                ? 'bg-green-50 text-green-700 border-purple-300'
                : 'text-gray-500 border-gray-300 hover:border-gray-400'
                } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              key={item}
            >
              {item}
            </span>
          ))}
        </div>

        <div className='my-6 flex items-center gap-2'>
          <label className="relative cursor-pointer">
            <input
              type="checkbox"
              onChange={(e) => setPublish(e.target.checked)}
              checked={publish}
              className='sr-only peer'
              disabled={loading}
            />
            <div className='w-9 h-5 bg-slate-300 rounded-full peer-checked:bg-green-500 transition'></div>
            <span className='absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition peer-checked:translate-x-4'></span>
          </label>
          <p className='text-sm'>Make this image Public</p>
        </div>

        <button
          type='submit'
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#00AD25] to-[#04FF50] text-white px-4 py-2 mt-2 text-sm rounded-lg cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed transition'
        >
          {loading
            ? <><Loader2 className='w-4 h-4 animate-spin' /> Generating...</>
            : <><Image className='w-5' /> Generate Image</>
          }
        </button>
      </form>

      {/* Right col */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <Image className='w-5 h-5 text-[#00AD25]' />
            <h1 className='text-xl font-semibold'>Generated image</h1>
          </div>
          {generatedImage && (
            <button
              onClick={handleDownload}
              className='flex items-center gap-1.5 text-xs text-gray-500 hover:text-green-600 border border-gray-200 hover:border-green-300 px-3 py-1 rounded-full transition'
            >
              <Download className='w-3.5 h-3.5' />
              Download
            </button>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className='flex-1 flex flex-col justify-center items-center gap-3 text-gray-400'>
            <Loader2 className='w-10 h-10 animate-spin text-green-400' />
            <p className='text-sm'>Image generate થઈ રહી છે...</p>
            <p className='text-xs text-gray-300'>સામાન્ય રીતે 10-20 seconds લાગે છે</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !generatedImage && (
          <div className='flex-1 flex justify-center items-center'>
            <div className='text-sm flex flex-col items-center gap-5 text-gray-400'>
              <Image className='w-9 h-9' />
              <p>Enter a topic and click "Generate image" to get started</p>
            </div>
          </div>
        )}

        {/* Generated image */}
        {!loading && generatedImage && (
          <div className='flex-1 mt-4 flex flex-col gap-3'>
            <img
              src={generatedImage.imageUrl}
              alt={generatedImage.prompt}
              className='w-full rounded-lg object-cover'
            />
            <div className='flex items-center gap-2 flex-wrap'>
              <span className='text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full'>
                {generatedImage.style}
              </span>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${generatedImage.publish ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                {generatedImage.publish ? 'Public' : 'Private'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default GenerateImages