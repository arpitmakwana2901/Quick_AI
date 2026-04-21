import { Hash, Sparkles, Loader2, Copy, Check } from 'lucide-react'
import React, { useState } from 'react'
import toast from 'react-hot-toast'
import axios from 'axios'
import { useAuth } from '@clerk/clerk-react'

const BlogTitles = () => {

  const blogCategories = ['General', 'Technology', 'Business', 'Health', 'Lifestyle', 'Education', 'Travel', 'Food']

  const [selectedCategory, setSelectedCategory] = useState('General')
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [titles, setTitles] = useState([])
  const [copiedIndex, setCopiedIndex] = useState(null)

  const { userId } = useAuth()

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    if (!input.trim()) {
      toast.error('Please enter a keyword first!')
      return
    }

    setLoading(true)
    setTitles([])

    try {
      const { data } = await axios.post('http://localhost:3000/api/blog-titles/generate', {
        keyword: input.trim(),
        category: selectedCategory,
        userId: userId || 'anonymous',
      })

      if (data.success) {
        setTitles(data.blogTitle.titles)
        toast.success('Titles generated and saved! 🎉')
      } else {
        toast.error(data.message || 'Something went wrong.')
      }

    } catch (error) {
      console.error('API Error:', error)
      toast.error('Server સાથે connect થઈ શક્યા નહીં. Backend ચાલુ છે?')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (title, index) => {
    navigator.clipboard.writeText(title)
    setCopiedIndex(index)
    toast.success('Copied!')
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  return (
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700'>

      {/* Left Column - Configuration */}
      <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200'>
        <div className='flex items-center gap-3'>
          <Sparkles className='w-6 text-[#8E37EB]' />
          <h1 className='text-xl font-semibold'>AI Blog Title Generator</h1>
        </div>

        <p className='mt-6 text-sm font-medium'>Keyword</p>
        <input
          onChange={(e) => setInput(e.target.value)}
          value={input}
          type='text'
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300 focus:border-purple-400 transition'
          placeholder='The future of artificial intelligence is...'
          required
          disabled={loading}
        />

        <p className='mt-4 text-sm font-medium'>Category</p>
        <div className='mt-3 flex gap-3 flex-wrap sm:max-w-9/11'>
          {blogCategories.map((item) => (
            <span
              key={item}
              onClick={() => !loading && setSelectedCategory(item)}
              className={`text-xs px-4 py-1 border rounded-full cursor-pointer transition
                ${selectedCategory === item
                  ? 'bg-purple-50 text-purple-700 border-purple-400'
                  : 'text-gray-500 border-gray-300 hover:border-gray-400'}
                ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {item}
            </span>
          ))}
        </div>
        <br />
        <button
          type='submit'
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#C341F6] to-[#8E37EB] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed transition'
        >
          {loading
            ? <><Loader2 className='w-4 h-4 animate-spin' /> Generating...</>
            : <><Hash className='w-5' /> Generate titles</>
          }
        </button>
      </form>

      {/* Right Column - Generated Titles */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96'>
        <div className='flex items-center gap-3'>
          <Hash className='w-5 h-5 text-[#8E37EB]' />
          <h1 className='text-xl font-semibold'>Generated titles</h1>
        </div>

        {/* Loading */}
        {loading && (
          <div className='flex-1 flex flex-col justify-center items-center gap-3 text-gray-400'>
            <Loader2 className='w-10 h-10 animate-spin text-purple-400' />
            <p className='text-sm'>Titles generated...</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && titles.length === 0 && (
          <div className='flex-1 flex justify-center items-center'>
            <div className='text-sm flex flex-col items-center gap-5 text-gray-400'>
              <Hash className='w-9 h-9' />
              <p>Enter a keyword and click "Generate titles" to get started</p>
            </div>
          </div>
        )}

        {/* Titles List */}
        {!loading && titles.length > 0 && (
          <div className='mt-4 flex flex-col gap-2'>
            {titles.map((title, index) => (
              <div
                key={index}
                className='flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-100 hover:border-purple-200 hover:bg-purple-50 transition group'
              >
                <div className='flex items-start gap-2'>
                  <span className='text-xs font-semibold text-purple-400 mt-0.5 min-w-[20px]'>{index + 1}.</span>
                  <p className='text-sm text-slate-700'>{title}</p>
                </div>
                <button
                  onClick={() => handleCopy(title, index)}
                  className='opacity-0 group-hover:opacity-100 transition flex items-center gap-1 text-xs text-gray-400 hover:text-purple-600 shrink-0'
                >
                  {copiedIndex === index
                    ? <Check className='w-3.5 h-3.5 text-green-500' />
                    : <Copy className='w-3.5 h-3.5' />
                  }
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default BlogTitles