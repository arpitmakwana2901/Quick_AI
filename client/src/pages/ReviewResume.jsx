import {
  FileText, Sparkles, Loader2, Upload, CheckCircle2,
  AlertCircle, Lightbulb, Star, Shield, ChevronDown, ChevronUp
} from 'lucide-react';
import React, { useState } from 'react'
import { useAuth } from '@clerk/clerk-react'
import axios from 'axios'
import toast from 'react-hot-toast'

const BASE = 'http://localhost:3000'

const ScoreRing = ({ score, label, color }) => {
  const r = 28
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ
  return (
    <div className='flex flex-col items-center gap-1'>
      <svg width='72' height='72' className='-rotate-90'>
        <circle cx='36' cy='36' r={r} fill='none' stroke='#f3f4f6' strokeWidth='7' />
        <circle cx='36' cy='36' r={r} fill='none' stroke={color} strokeWidth='7'
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap='round'
          style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div className='text-center -mt-1'>
        <p className='text-xl font-bold text-gray-700'>{score}</p>
        <p className='text-[10px] text-gray-400'>{label}</p>
      </div>
    </div>
  )
}

const Section = ({ icon: Icon, title, items, color, bgColor, borderColor }) => {
  const [open, setOpen] = useState(true)
  return (
    <div className={`rounded-xl border ${borderColor} ${bgColor} overflow-hidden`}>
      <button onClick={() => setOpen(o => !o)} className='w-full flex items-center justify-between px-4 py-3'>
        <div className='flex items-center gap-2'>
          <Icon className={`w-4 h-4 ${color}`} />
          <span className='text-sm font-semibold text-gray-700'>{title}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${color} border ${borderColor}`}>{items.length}</span>
        </div>
        {open ? <ChevronUp className='w-4 h-4 text-gray-400' /> : <ChevronDown className='w-4 h-4 text-gray-400' />}
      </button>
      {open && (
        <div className='px-4 pb-3 flex flex-col gap-2'>
          {items.map((item, i) => (
            <div key={i} className='flex items-start gap-2.5 text-sm text-gray-600'>
              <Icon className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${color}`} />
              <span>{item}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const ReviewResume = () => {
  const [resumeFile, setResumeFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const fileInputRef = React.useRef(null)

  const { has, userId } = useAuth()
  const isPremium = has({ plan: 'premium' })

  const handleFile = (file) => {
    if (!file) return
    if (file.type !== 'application/pdf') { toast.error('Matra PDF file upload karo!'); return }
    if (file.size > 5 * 1024 * 1024) { toast.error('PDF 5MB thi nani hovi joie!'); return }
    setResumeFile(file)
    setAnalysis(null)
    toast.success(`"${file.name}" select thayo`)
  }

  const onFileChange = (e) => handleFile(e.target.files[0])

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

  const onSubmitHandler = async (e) => {
    e.preventDefault()
    if (!isPremium) { toast.error('Resume Review karva Premium plan joie!'); return }
    if (!resumeFile) { toast.error('Pehla PDF resume upload karo!'); return }

    setLoading(true)
    setAnalysis(null)
    try {
      setLoadingMsg('PDF prepare thai rahi che...')
      const pdfBase64 = await fileToBase64(resumeFile)
      setLoadingMsg('Groq AI resume analyze kari raho che...')
      const { data } = await axios.post(`${BASE}/api/resume/review`, {
        pdfBase64,
        fileName: resumeFile.name,
        userId: userId || 'anonymous',
      })
      if (data.success) {
        setAnalysis(data.analysis)
        toast.success('Resume analysis complete!')
      } else {
        toast.error(data.message || 'Koi error avyo')
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Server error. Backend chalu che?')
    } finally {
      setLoading(false)
      setLoadingMsg('')
    }
  }

  const handleReset = () => {
    setResumeFile(null)
    setAnalysis(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const scoreColor = (s) => s >= 75 ? '#00DA83' : s >= 50 ? '#F6AB41' : '#FF4938'

  return (
    <div className='h-full overflow-y-auto p-6 flex items-start flex-wrap gap-5 text-slate-700'>

      {/* LEFT COL */}
      <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col gap-4'>
        <div className='flex items-center gap-3'>
          <Sparkles className='w-6 text-[#00DA83]' />
          <div>
            <h1 className='text-xl font-semibold'>Resume Review</h1>
            <p className='text-xs text-gray-400'>Groq AI thi tara resume nu detailed analysis</p>
          </div>
        </div>

        {!isPremium ? (
          <div className='bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5'>
            <p className='text-xs text-amber-700 font-medium'>★ Premium feature — Resume review karva Upgrade karo</p>
          </div>
        ) : (
          <div className='bg-green-50 border border-green-200 rounded-lg px-3 py-2'>
            <p className='text-xs text-green-700 font-medium'>✓ Premium active — Resume review available</p>
          </div>
        )}

        <div>
          <p className='text-sm font-medium mb-2'>Upload Resume <span className='text-red-400'>*</span></p>
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all duration-200
              ${resumeFile ? 'border-green-300 bg-green-50' : 'border-gray-300 hover:border-green-300 hover:bg-green-50'}`}
          >
            {resumeFile ? (
              <div className='flex flex-col items-center gap-2'>
                <div className='w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center'>
                  <FileText className='w-6 h-6 text-green-600' />
                </div>
                <p className='text-sm font-medium text-green-700 text-center max-w-[260px] truncate'>{resumeFile.name}</p>
                <p className='text-xs text-green-500'>{(resumeFile.size / 1024).toFixed(1)} KB · Click to change</p>
              </div>
            ) : (
              <>
                <Upload className='w-9 h-9 text-gray-400 mb-2' />
                <p className='text-sm font-medium text-gray-600'>Click to upload PDF resume</p>
                <p className='text-xs text-gray-400 mt-1'>PDF only — max 5MB</p>
              </>
            )}
          </div>
          <input ref={fileInputRef} type='file' accept='application/pdf' onChange={onFileChange} className='hidden' disabled={loading} />
        </div>

        <button type='submit' disabled={loading || !resumeFile}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#00DA83] to-[#009BB3] text-white px-4 py-2.5 text-sm rounded-xl font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed hover:opacity-90 transition'>
          {loading
            ? <><Loader2 className='w-4 h-4 animate-spin' /> {loadingMsg || 'Analyzing...'}</>
            : <><FileText className='w-4 h-4' /> Review Resume</>}
        </button>

        {(resumeFile || analysis) && !loading && (
          <button type='button' onClick={handleReset} className='text-xs text-gray-400 hover:text-red-400 text-center transition'>
            Reset & Start Over
          </button>
        )}
      </form>

      {/* RIGHT COL */}
      <div className='w-full max-w-lg p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col gap-4 min-h-96'>
        <div className='flex items-center gap-3'>
          <FileText className='w-5 h-5 text-[#00DA83]' />
          <div>
            <h1 className='text-xl font-semibold'>Analysis Results</h1>
            <p className='text-xs text-gray-400'>AI-powered resume feedback</p>
          </div>
        </div>

        {loading && (
          <div className='flex-1 flex flex-col items-center justify-center gap-4 py-10'>
            <div className='relative'>
              <div className='w-16 h-16 rounded-full border-4 border-green-100 border-t-green-400 animate-spin' />
              <Sparkles className='w-6 h-6 text-green-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2' />
            </div>
            <div className='text-center'>
              <p className='text-sm font-medium text-gray-600'>{loadingMsg}</p>
              <p className='text-xs text-gray-400 mt-1'>Groq AI resume nu deep analysis kari raho che...</p>
            </div>
            <div className='w-full max-w-xs space-y-2 mt-1'>
              {['PDF upload & read', 'AI content analysis', 'Score calculation', 'Save to MongoDB'].map((step, i) => (
                <div key={i} className='flex items-center gap-2 text-xs text-gray-400'>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${i <= 1 ? 'bg-green-400 text-white' : 'bg-gray-200 text-gray-400'}`}>
                    {i <= 1 ? '✓' : i + 1}
                  </div>
                  {step}
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && !analysis && (
          <div className='flex-1 flex flex-col items-center justify-center gap-4 py-10 text-gray-400'>
            <div className='w-20 h-20 rounded-2xl bg-gradient-to-br from-green-50 to-teal-50 border-2 border-dashed border-green-200 flex items-center justify-center'>
              <FileText className='w-9 h-9 text-green-300' />
            </div>
            <div className='text-center'>
              <p className='text-sm font-medium text-gray-500'>No analysis yet</p>
            </div>
          </div>
        )}

        {!loading && analysis && (
          <div className='flex flex-col gap-4 overflow-y-auto'>

            {/* Score rings */}
            <div className='flex justify-around items-center bg-gray-50 rounded-xl p-4'>
              <ScoreRing score={analysis.overallScore} label='Overall Score' color={scoreColor(analysis.overallScore)} />
              <div className='w-px h-16 bg-gray-200' />
              <ScoreRing score={analysis.atsScore} label='ATS Score' color={scoreColor(analysis.atsScore)} />
              <div className='w-px h-16 bg-gray-200' />
              <div className='flex flex-col items-center gap-1'>
                <div className='text-2xl'>{analysis.overallScore >= 80 ? '🌟' : analysis.overallScore >= 60 ? '👍' : '💪'}</div>
                <p className='text-xs text-gray-500 font-medium text-center'>
                  {analysis.overallScore >= 80 ? 'Excellent!' : analysis.overallScore >= 60 ? 'Good Work' : 'Needs Work'}
                </p>
              </div>
            </div>

            {/* Summary */}
            <div className='bg-blue-50 border border-blue-200 rounded-xl px-4 py-3'>
              <div className='flex items-center gap-2 mb-1.5'>
                <Star className='w-4 h-4 text-blue-500' />
                <p className='text-xs font-semibold text-blue-700'>Overall Summary</p>
              </div>
              <p className='text-sm text-blue-800 leading-relaxed'>{analysis.summary}</p>
            </div>

            {analysis.strengths?.length > 0 && (
              <Section icon={CheckCircle2} title='Strengths' items={analysis.strengths}
                color='text-green-600' bgColor='bg-green-50' borderColor='border-green-200' />
            )}

            {analysis.improvements?.length > 0 && (
              <Section icon={AlertCircle} title='Areas to Improve' items={analysis.improvements}
                color='text-orange-500' bgColor='bg-orange-50' borderColor='border-orange-200' />
            )}

            {analysis.suggestions?.length > 0 && (
              <Section icon={Lightbulb} title='Action Suggestions' items={analysis.suggestions}
                color='text-purple-600' bgColor='bg-purple-50' borderColor='border-purple-200' />
            )}

            <div className='flex items-center gap-2 text-xs text-gray-400 justify-center pb-1'>
              <Shield className='w-3 h-3' />
              <span>Analysis MongoDB maa save thayo ✓ | Powered by Groq AI</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ReviewResume