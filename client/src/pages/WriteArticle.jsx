import { Edit, Sparkles, Loader2, Copy, Check } from 'lucide-react'
import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import axios from 'axios'
import { useAuth } from '@clerk/clerk-react'

const WriteArticle = () => {

  const articleLength = [
    { length: 800, text: 'Short (500-800 words)' },
    { length: 1200, text: 'Medium (800-1200 words)' },
    { length: 1600, text: 'Long (1200+ words)' },
  ]

  const [selectedLength, setSelectedLength] = useState(articleLength[0])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [article, setArticle] = useState(null)
  const [copied, setCopied] = useState(false)

  const { userId } = useAuth()

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    if (!input.trim()) {
      toast.error('Please enter a topic first!')
      return
    }

    setLoading(true)
    setArticle(null)

    try {
      const { data } = await axios.post('http://localhost:3000/api/article/generate', {
        topic: input.trim(),
        length: selectedLength.length,
        lengthLabel: selectedLength.text,
        userId: userId || 'anonymous',
      })

      if (data.success) {
        setArticle(data.article)
        toast.success('Article generated and saved! 🎉')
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

  const handleCopy = () => {
    if (!article?.content) return
    navigator.clipboard.writeText(article.content)
    setCopied(true)
    toast.success('Copied!')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700'>

      {/* Left Column - Configuration */}
      <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200'>
        <div className='flex items-center gap-3'>
          <Sparkles className='w-6 text-[#4A7AFF]' />
          <h1 className='text-xl font-semibold'>Article Configuration</h1>
        </div>

        <p className='mt-6 text-sm font-medium'>Article Topic</p>
        <input
          onChange={(e) => setInput(e.target.value)}
          value={input}
          type='text'
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300 focus:border-blue-400 transition'
          placeholder='The future of artificial intelligence is...'
          required
          disabled={loading}
        />

        <p className='mt-4 text-sm font-medium'>Article Length</p>
        <div className='mt-3 flex gap-3 flex-wrap sm:max-w-9/11'>
          {articleLength.map((item, index) => (
            <span
              key={index}
              onClick={() => !loading && setSelectedLength(item)}
              className={`text-xs px-4 py-1 border rounded-full cursor-pointer transition
                ${selectedLength.text === item.text
                  ? 'bg-blue-50 text-blue-700 border-blue-400'
                  : 'text-gray-500 border-gray-300 hover:border-gray-400'}
                ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {item.text}
            </span>
          ))}
        </div>
        <br />
        <button
          type='submit'
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#226BFF] to-[#65ADFF] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed transition'
        >
          {loading
            ? <><Loader2 className='w-4 h-4 animate-spin' /> Generating...</>
            : <><Edit className='w-5' /> Generate article</>
          }
        </button>
      </form>

      {/* Right Column - Generated Article */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96 max-h-[600px]'>

        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <Edit className='w-5 h-5 text-[#4A7AFF]' />
            <h1 className='text-xl font-semibold'>Generated article</h1>
          </div>
          {article && (
            <button
              onClick={handleCopy}
              className='flex items-center gap-1.5 text-xs text-gray-500 hover:text-blue-600 border border-gray-200 hover:border-blue-300 px-3 py-1 rounded-full transition'
            >
              {copied ? <Check className='w-3.5 h-3.5' /> : <Copy className='w-3.5 h-3.5' />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className='flex-1 flex flex-col justify-center items-center gap-3 text-gray-400'>
            <Loader2 className='w-10 h-10 animate-spin text-blue-400' />
            <p className='text-sm'>Article generated...</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !article && (
          <div className='flex-1 flex justify-center items-center'>
            <div className='text-sm flex flex-col items-center gap-5 text-gray-400'>
              <Edit className='w-9 h-9' />
              <p>Enter a topic and click "Generate article" to get started</p>
            </div>
          </div>
        )}

        {/* Article content */}
        {!loading && article && (
          <div className='flex-1 overflow-y-auto mt-4'>
            <div className='mb-3 pb-2 border-b flex gap-4 text-xs text-gray-400'>
              <span>📝 <strong className='text-gray-600'>{article.topic}</strong></span>
              <span>📏 ~{article.wordCount} words</span>
            </div>
            <div className='prose prose-sm max-w-none text-slate-700'>
              <ReactMarkdown>{article.content}</ReactMarkdown>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default WriteArticle