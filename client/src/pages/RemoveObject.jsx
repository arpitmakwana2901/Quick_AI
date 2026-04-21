import { Scissors, Sparkles, Loader2, Download, Upload, Eraser, ImageIcon } from 'lucide-react';
import React, { useState, useRef, useCallback } from 'react'
import { useAuth } from '@clerk/clerk-react'
import axios from 'axios'
import toast from 'react-hot-toast'

const BASE = 'http://localhost:3000'

const RemoveObject = () => {
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [resultUrl, setResultUrl] = useState(null)
  const [objectDescription, setObjectDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef(null)

  const { has } = useAuth()
  const isPremium = has({ plan: 'premium' })

  // -------- File select / drag-drop --------
  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Matra image file upload karo (JPG, PNG, WEBP)')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image 10MB thi nani hovi joie')
      return
    }
    setImageFile(file)
    setResultUrl(null)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const onFileChange = (e) => {
    const file = e.target.files[0]
    if (file) handleFile(file)
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [])

  const onDragOver = (e) => { e.preventDefault(); setDragOver(true) }
  const onDragLeave = () => setDragOver(false)

  // -------- File → PNG Base64 (Stability AI ne PNG joie) --------
  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = reject
      reader.onload = (e) => {
        const img = new Image()
        img.onerror = reject
        img.onload = () => {
          // Canvas thi PNG maa convert karo (alpha channel support)
          const canvas = document.createElement('canvas')
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0)
          // PNG format ma export karo
          resolve(canvas.toDataURL('image/png'))
        }
        img.src = e.target.result
      }
      reader.readAsDataURL(file)
    })

  // -------- Submit --------
  const onSubmitHandler = async (e) => {
    e.preventDefault()

    if (!isPremium) {
      toast.error('★ Object remove કરવા Premium plan જોઈએ!')
      return
    }
    if (!imageFile) {
      toast.error('Please pehla image upload karo!')
      return
    }
    if (!objectDescription.trim()) {
      toast.error('Remove karvanu object describe karo!')
      return
    }

    setLoading(true)
    setResultUrl(null)

    try {
      setLoadingMsg('Image prepare thai rahi che...')
      const imageBase64 = await fileToBase64(imageFile)

      setLoadingMsg('Stability AI object remove kari raho che...')
      const { data } = await axios.post(`${BASE}/api/remove-object/process`, {
        imageBase64,
        originalName: imageFile.name,
        objectDescription: objectDescription.trim(),
      })

      if (data.success) {
        setResultUrl(data.resultImageBase64)
        toast.success('Object successfully remove thayo! 🎉')
      } else {
        toast.error(data.message || 'Koi error avyo')
      }

    } catch (error) {
      console.error('RemoveObject Error:', error)
      const msg = error?.response?.data?.message || 'Server error. Backend chalu che?'
      toast.error(msg)
    } finally {
      setLoading(false)
      setLoadingMsg('')
    }
  }

  // -------- Download --------
  const handleDownload = () => {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = `quickai-object-removed-${Date.now()}.png`
    a.click()
  }

  // -------- Reset --------
  const handleReset = () => {
    setImageFile(null)
    setPreviewUrl(null)
    setResultUrl(null)
    setObjectDescription('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className='h-full overflow-y-auto p-6 flex items-start flex-wrap gap-5 text-slate-700'>

      {/* ===== LEFT COL — Input ===== */}
      <form
        onSubmit={onSubmitHandler}
        className='w-full max-w-lg p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col gap-4'
      >
        {/* Header */}
        <div className='flex items-center gap-3'>
          <Scissors className='w-6 text-[#FF4938]' />
          <div>
            <h1 className='text-xl font-semibold'>Remove Object</h1>
            <p className='text-xs text-gray-400'>Stability AI thi image mathi object remove karo</p>
          </div>
        </div>

        {/* Premium warning */}
        {!isPremium && (
          <div className='bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5'>
            <p className='text-xs text-amber-700 font-medium'>
              ★ Premium feature — Object remove karvaa Upgrade karo
            </p>
          </div>
        )}

        {/* Upload Area */}
        <div>
          <p className='text-sm font-medium mb-2'>
            Upload Image <span className='text-red-400'>*</span>
          </p>

          <div
            onClick={() => fileInputRef.current?.click()}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 min-h-[160px]
              ${dragOver
                ? 'border-orange-400 bg-orange-50 scale-[1.01]'
                : previewUrl
                  ? 'border-orange-300 bg-orange-50'
                  : 'border-gray-300 hover:border-orange-300 hover:bg-orange-50'
              }`}
          >
            {previewUrl ? (
              <div className='relative w-full flex flex-col items-center gap-2'>
                <img
                  src={previewUrl}
                  alt='preview'
                  className='max-h-44 rounded-lg object-contain'
                />
                <p className='text-xs text-orange-500 font-medium'>Click to change image</p>
              </div>
            ) : (
              <>
                <Upload className='w-9 h-9 text-gray-400 mb-2' />
                <p className='text-sm font-medium text-gray-600'>Click to upload or drag & drop</p>
                <p className='text-xs text-gray-400 mt-1'>JPG, PNG, WEBP — max 10MB</p>
              </>
            )}
          </div>

          <input
            ref={fileInputRef}
            onChange={onFileChange}
            type='file'
            accept='image/*'
            className='hidden'
            disabled={loading}
          />

          {imageFile && (
            <p className='text-xs text-gray-400 mt-1.5 truncate flex items-center gap-1'>
              <ImageIcon className='w-3 h-3' /> {imageFile.name}
            </p>
          )}
        </div>

        {/* Object Description */}
        <div>
          <label className='text-sm font-medium'>
            Describe object to remove <span className='text-red-400'>*</span>
          </label>
          <textarea
            value={objectDescription}
            onChange={e => setObjectDescription(e.target.value)}
            placeholder='Describe your image'
            rows={3}
            disabled={loading}
            maxLength={300}
            className='w-full text-sm border border-gray-300 rounded-lg px-3 py-2.5 outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-100 resize-none placeholder-gray-400 disabled:opacity-60 transition'
          />
        </div>

        {/* Submit Button */}
        <button
          type='submit'
          disabled={loading || !imageFile || !objectDescription.trim()}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#F6AB41] to-[#FF4938] text-white px-4 py-2.5 text-sm rounded-xl font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed hover:opacity-90 transition'
        >
          {loading
            ? <><Loader2 className='w-4 h-4 animate-spin' /> {loadingMsg || 'Processing...'}</>
            : <><Scissors className='w-4 h-4' /> Remove Object</>
          }
        </button>

        {/* Reset link */}
        {(imageFile || resultUrl) && !loading && (
          <button
            type='button'
            onClick={handleReset}
            className='text-xs text-gray-400 hover:text-red-400 text-center transition'
          >
            Reset & Start Over
          </button>
        )}
      </form>

      {/* ===== RIGHT COL — Result ===== */}
      <div className='w-full max-w-lg p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col gap-4 min-h-96'>

        {/* Header */}
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <Eraser className='w-5 h-5 text-[#FF4938]' />
            <div>
              <h1 className='text-xl font-semibold'>Result</h1>
              <p className='text-xs text-gray-400'>AI-generated output</p>
            </div>
          </div>
          {resultUrl && (
            <button
              onClick={handleDownload}
              className='flex items-center gap-1.5 text-xs text-gray-500 hover:text-orange-600 border border-gray-200 hover:border-orange-300 px-3 py-1.5 rounded-full transition'
            >
              <Download className='w-3.5 h-3.5' />
              Download
            </button>
          )}
        </div>

        {/* Loading state */}
        {loading && (
          <div className='flex-1 flex flex-col items-center justify-center gap-4 py-10'>
            <div className='relative'>
              <div className='w-16 h-16 rounded-full border-4 border-orange-100 border-t-orange-400 animate-spin' />
              <Scissors className='w-6 h-6 text-orange-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2' />
            </div>
            <div className='text-center'>
              <p className='text-sm font-medium text-gray-600'>{loadingMsg || 'Processing...'}</p>
              <p className='text-xs text-gray-400 mt-1'>Stability AI object ne detect ane remove kari rahyo che</p>
            </div>
            <div className='w-full max-w-xs space-y-2 mt-2'>
              {['Image upload & prepare', 'Stability AI erase processing', 'Result generate', 'Save to MongoDB'].map((step, i) => (
                <div key={i} className='flex items-center gap-2 text-xs text-gray-400'>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold
                    ${i === 0 ? 'bg-orange-400 text-white' : 'bg-gray-200 text-gray-400'}`}>
                    {i < 1 ? '✓' : i + 1}
                  </div>
                  {step}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!loading && !resultUrl && (
          <div className='flex-1 flex flex-col items-center justify-center gap-4 py-10 text-gray-400'>
            <div className='w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-50 to-red-50 border-2 border-dashed border-orange-200 flex items-center justify-center'>
              <Scissors className='w-9 h-9 text-orange-300' />
            </div>
            <div className='text-center'>
              <p className='text-sm font-medium text-gray-500'>No result yet</p>
            </div>
            
          </div>
        )}

        {/* Result — Before/After + Full image */}
        {!loading && resultUrl && (
          <div className='flex-1 flex flex-col gap-4'>

            {/* Before / After side by side */}
            <div className='grid grid-cols-2 gap-3'>
              <div className='flex flex-col gap-1.5'>
                <span className='text-xs font-medium text-gray-500 text-center'>Before</span>
                <div className='rounded-lg overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center min-h-[140px]'>
                  <img src={previewUrl} alt='Original' className='max-w-full max-h-40 object-contain' />
                </div>
              </div>
              <div className='flex flex-col gap-1.5'>
                <span className='text-xs font-medium text-orange-500 text-center'>After ✨</span>
                <div
                  className='rounded-lg overflow-hidden border border-orange-200 flex items-center justify-center min-h-[140px]'
                  style={{
                    backgroundImage: `linear-gradient(45deg,#e5e7eb 25%,transparent 25%),linear-gradient(-45deg,#e5e7eb 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e5e7eb 75%),linear-gradient(-45deg,transparent 75%,#e5e7eb 75%)`,
                    backgroundSize: '16px 16px',
                    backgroundPosition: '0 0,0 8px,8px -8px,-8px 0px',
                  }}
                >
                  <img src={resultUrl} alt='Object Removed' className='max-w-full max-h-40 object-contain' />
                </div>
              </div>
            </div>

            {/* Removed object info */}
            {objectDescription && (
              <div className='bg-green-50 border border-green-200 rounded-lg px-3 py-2 flex items-center gap-2'>
                <Scissors className='w-4 h-4 text-green-500 flex-shrink-0' />
                <div>
                  <p className='text-xs text-green-700 font-medium'>Successfully removed:</p>
                  <p className='text-xs text-green-600'>"{objectDescription}"</p>
                </div>
              </div>
            )}

            {/* Full result */}
            <div>
              <p className='text-xs font-medium text-gray-500 mb-1.5'>Full Result Image</p>
              <div
                className='rounded-xl overflow-hidden border border-gray-200 flex items-center justify-center p-2'
                style={{
                  backgroundImage: `linear-gradient(45deg,#f3f4f6 25%,transparent 25%),linear-gradient(-45deg,#f3f4f6 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#f3f4f6 75%),linear-gradient(-45deg,transparent 75%,#f3f4f6 75%)`,
                  backgroundSize: '20px 20px',
                  backgroundPosition: '0 0,0 10px,10px -10px,-10px 0px',
                }}
              >
                <img src={resultUrl} alt='Result' className='max-w-full max-h-80 object-contain rounded-lg' />
              </div>
            </div>

            <p className='text-xs text-gray-400 text-center'>
              ✅ Object removed & saved to MongoDB — Download button thi save karo
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default RemoveObject