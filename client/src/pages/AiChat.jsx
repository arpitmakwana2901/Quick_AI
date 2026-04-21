import React, { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { useUser } from '@clerk/clerk-react'
import { useNavigate } from 'react-router-dom'
import {
  Send, Plus, Trash2, MessageSquare, Bot, User,
  Loader2, Sparkles, Menu, Crown, AlertCircle
} from 'lucide-react'

const BASE = 'http://localhost:3000'

// Free plan daily limit (server ma pan same hovu joie)
const FREE_DAILY_LIMIT = 10

const AiChat = () => {
  const { user, isLoaded } = useUser()
  const navigate = useNavigate()

  // Clerk plan check — Protect component jevu j logic
  // user.publicMetadata.plan OR clerk subscription check
  // Sidebar.jsx ma `Protect plan='premium'` use thay che — same logic
  const isPremium =
    user?.publicMetadata?.plan === 'premium' ||
    user?.organizationMemberships?.some(m => m.role === 'org:premium') ||
    false

  const [sessions, setSessions] = useState([])
  const [activeSessionId, setActiveSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // Free plan usage state
  const [usage, setUsage] = useState({ used: 0, limit: FREE_DAILY_LIMIT, remaining: FREE_DAILY_LIMIT })

  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)

  // ----------- Auto scroll -----------
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // ----------- Textarea auto resize -----------
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`
    }
  }, [input])

  // ----------- Load on mount -----------
  useEffect(() => {
    if (!isLoaded) return
    if (!user) {
      toast.error('Login karo pehla!')
      navigate('/')
      return
    }
    fetchSessions()
    if (!isPremium) fetchUsage()
  }, [isLoaded, user])

  const fetchUsage = async () => {
    try {
      const { data } = await axios.get(`${BASE}/api/chat/usage`, {
        params: { userId: user.id },
      })
      if (data.success) setUsage(data)
    } catch {
      // silent fail
    }
  }

  const fetchSessions = async () => {
    try {
      setLoadingSessions(true)
      const { data } = await axios.get(`${BASE}/api/chat/sessions`, {
        params: { userId: user.id },
      })
      if (data.success) setSessions(data.sessions)
    } catch {
      toast.error('Sessions load kari shakaya nahi')
    } finally {
      setLoadingSessions(false)
    }
  }

  // ----------- Load messages for a session -----------
  const loadSession = async (sessionId) => {
    try {
      setMessages([])
      setActiveSessionId(sessionId)
      const { data } = await axios.get(`${BASE}/api/chat/session/${sessionId}`, {
        params: { userId: user.id },
      })
      if (data.success) {
        setMessages(data.session.messages)
      }
    } catch {
      toast.error('Chat load kari shakaya nahi')
    }
  }

  // ----------- New Chat -----------
  const startNewChat = () => {
    setActiveSessionId(null)
    setMessages([])
    setInput('')
    textareaRef.current?.focus()
  }

  // ----------- Delete Session -----------
  const deleteSession = async (e, sessionId) => {
    e.stopPropagation()
    try {
      await axios.delete(`${BASE}/api/chat/session/${sessionId}`, {
        params: { userId: user.id },
      })
      setSessions(prev => prev.filter(s => s._id !== sessionId))
      if (activeSessionId === sessionId) startNewChat()
      toast.success('Chat deleted')
    } catch {
      toast.error('Delete failed')
    }
  }

  // ----------- Send Message -----------
  const sendMessage = async () => {
    if (!input.trim() || loading) return

    // Free plan limit check (client-side quick check)
    if (!isPremium && usage.remaining <= 0) {
      toast.error(`Daily limit (${FREE_DAILY_LIMIT} messages) puri thai gai! Premium upgrade karo.`, { duration: 4000 })
      return
    }

    const userMessage = input.trim()
    setInput('')

    // Optimistic UI
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setLoading(true)

    try {
      const { data } = await axios.post(`${BASE}/api/chat/send`, {
        sessionId: activeSessionId,
        message: userMessage,
        userId: user.id,           // ✅ Clerk user ID moklo
        plan: isPremium ? 'premium' : 'free',  // ✅ Plan moklo
      })

      if (data.success) {
        setActiveSessionId(data.sessionId)
        setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])
        await fetchSessions()
        // Usage update karo
        if (!isPremium) {
          setUsage(prev => ({
            ...prev,
            used: prev.used + 1,
            remaining: Math.max(0, prev.remaining - 1),
          }))
        }
      } else if (data.planError) {
        // Server-side plan limit hit
        toast.error(data.message, { duration: 5000 })
        setMessages(prev => prev.slice(0, -1))
      } else {
        toast.error(data.message || 'Something went wrong')
        setMessages(prev => prev.slice(0, -1))
      }
    } catch (error) {
      const errMsg = error?.response?.data?.message
      if (error?.response?.data?.planError) {
        toast.error(errMsg || 'Plan limit reached!', { duration: 5000 })
      } else {
        toast.error('Server error. Backend chalu che?')
      }
      setMessages(prev => prev.slice(0, -1))
    } finally {
      setLoading(false)
      textareaRef.current?.focus()
    }
  }

  // ----------- Enter key send -----------
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const suggestions = [
    'Explain machine learning in simple terms',
    'Write a Python function to sort a list',
    'What are the best practices in React?',
    'Create a business plan for a startup',
  ]

  if (!isLoaded) {
    return (
      <div className='h-full flex items-center justify-center'>
        <Loader2 className='w-8 h-8 animate-spin text-blue-500' />
      </div>
    )
  }

  return (
    <div className='h-full flex overflow-hidden bg-gray-50'>

      {/* ===== SIDEBAR ===== */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-0'} flex-shrink-0 transition-all duration-300 overflow-hidden bg-white border-r border-gray-200 flex flex-col`}>

        {/* Sidebar Header */}
        <div className='p-3 border-b border-gray-100'>
          <button
            onClick={startNewChat}
            className='w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition'
          >
            <Plus className='w-4 h-4' />
            New Chat
          </button>
        </div>

        {/* ✅ Free Plan Usage Bar */}
        {!isPremium && (
          <div className='px-3 py-2 border-b border-gray-100'>
            <div className='flex items-center justify-between mb-1'>
              <span className='text-xs text-gray-500'>Today's usage</span>
              <span className='text-xs font-medium text-gray-700'>{usage.used}/{usage.limit}</span>
            </div>
            <div className='w-full bg-gray-200 rounded-full h-1.5'>
              <div
                className={`h-1.5 rounded-full transition-all ${usage.remaining === 0 ? 'bg-red-500' : 'bg-blue-500'}`}
                style={{ width: `${Math.min(100, (usage.used / usage.limit) * 100)}%` }}
              />
            </div>
            {usage.remaining === 0 && (
              <p className='text-xs text-red-500 mt-1 flex items-center gap-1'>
                <AlertCircle className='w-3 h-3' /> Limit puri! Upgrade karo.
              </p>
            )}
          </div>
        )}

        {/* ✅ Premium Badge */}
        {isPremium && (
          <div className='px-3 py-2 border-b border-gray-100'>
            <div className='flex items-center gap-1.5 text-xs text-yellow-600 font-medium'>
              <Crown className='w-3.5 h-3.5' />
              Premium Plan — Unlimited
            </div>
          </div>
        )}

        {/* Sessions List */}
        <div className='flex-1 overflow-y-auto p-2'>
          {loadingSessions ? (
            <div className='flex justify-center py-8'>
              <Loader2 className='w-5 h-5 animate-spin text-gray-400' />
            </div>
          ) : sessions.length === 0 ? (
            <p className='text-xs text-gray-400 text-center py-8 px-2'>
              No chats yet. Start a new conversation!
            </p>
          ) : (
            sessions.map(session => (
              <div
                key={session._id}
                onClick={() => loadSession(session._id)}
                className={`group flex items-start gap-2 p-2.5 rounded-lg cursor-pointer mb-1 transition
                  ${activeSessionId === session._id
                    ? 'bg-blue-50 text-blue-700'
                    : 'hover:bg-gray-100 text-gray-600'
                  }`}
              >
                <MessageSquare className='w-3.5 h-3.5 mt-0.5 flex-shrink-0' />
                <div className='flex-1 min-w-0'>
                  <p className='text-xs font-medium truncate'>{session.title}</p>
                  <p className='text-xs text-gray-400'>{session.messageCount} messages</p>
                </div>
                <button
                  onClick={(e) => deleteSession(e, session._id)}
                  className='opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-500 transition'
                >
                  <Trash2 className='w-3 h-3' />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ===== MAIN CHAT AREA ===== */}
      <div className='flex-1 flex flex-col min-w-0'>

        {/* Chat Header */}
        <div className='flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200'>
          <button
            onClick={() => setSidebarOpen(p => !p)}
            className='p-1.5 hover:bg-gray-100 rounded-lg transition text-gray-500'
          >
            <Menu className='w-4 h-4' />
          </button>
          <div className='flex items-center gap-2'>
            <div className='w-7 h-7 rounded-full bg-gradient-to-r from-[#226BFF] to-[#9234EA] flex items-center justify-center'>
              <Sparkles className='w-3.5 h-3.5 text-white' />
            </div>
            <div>
              <h1 className='text-sm font-semibold text-gray-800'>QUICK AI Chat</h1>
              <p className='text-xs text-gray-400'>Powered by Llama 3.3</p>
            </div>
          </div>

          {/* ✅ Plan badge in header */}
          <div className='ml-auto'>
            {isPremium ? (
              <span className='flex items-center gap-1 text-xs bg-yellow-50 text-yellow-600 border border-yellow-200 px-2 py-0.5 rounded-full font-medium'>
                <Crown className='w-3 h-3' /> Premium
              </span>
            ) : (
              <span className='text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full'>
                Free · {usage.remaining} left today
              </span>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div className='flex-1 overflow-y-auto px-4 py-6'>

          {/* Empty / Welcome State */}
          {messages.length === 0 && !loading && (
            <div className='h-full flex flex-col items-center justify-center max-w-xl mx-auto text-center'>
              <div className='w-16 h-16 rounded-2xl bg-gradient-to-r from-[#226BFF] to-[#9234EA] flex items-center justify-center mb-4'>
                <Sparkles className='w-8 h-8 text-white' />
              </div>
              <h2 className='text-2xl font-bold text-gray-800 mb-2'>Hello! I'm QUICK AI</h2>
              <p className='text-gray-500 text-sm mb-8'>How can I help you today? Ask me anything!</p>

              {/* ✅ Free plan limit warning on welcome screen */}
              {!isPremium && (
                <div className='mb-6 w-full bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-left'>
                  <p className='text-sm text-blue-700 font-medium'>Free Plan</p>
                  <p className='text-xs text-blue-600 mt-0.5'>
                    Tame aaj {usage.remaining} message karvi shako cho ({FREE_DAILY_LIMIT} total/day).
                    {usage.remaining < 3 && ' Upgrade karo unlimited access mate!'}
                  </p>
                </div>
              )}

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-2 w-full'>
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => { setInput(s); textareaRef.current?.focus() }}
                    className='text-left p-3 text-xs text-gray-600 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition'
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          <div className='max-w-3xl mx-auto space-y-6'>
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs font-bold
                  ${msg.role === 'user'
                    ? 'bg-gradient-to-r from-[#F6AB41] to-[#FF4938]'
                    : 'bg-gradient-to-r from-[#226BFF] to-[#9234EA]'
                  }`}>
                  {msg.role === 'user'
                    ? <User className='w-4 h-4' />
                    : <Bot className='w-4 h-4' />
                  }
                </div>
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm
                  ${msg.role === 'user'
                    ? 'bg-gradient-to-r from-[#226BFF] to-[#65ADFF] text-white rounded-tr-sm'
                    : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'
                  }`}>
                  {msg.role === 'assistant' ? (
                    <div className='prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-pre:bg-gray-900 prose-pre:text-gray-100 prose-code:bg-gray-100 prose-code:px-1 prose-code:rounded'>
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className='whitespace-pre-wrap'>{msg.content}</p>
                  )}
                </div>
              </div>
            ))}

            {/* AI Typing indicator */}
            {loading && (
              <div className='flex gap-3'>
                <div className='w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-white bg-gradient-to-r from-[#226BFF] to-[#9234EA]'>
                  <Bot className='w-4 h-4' />
                </div>
                <div className='bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm'>
                  <div className='flex items-center gap-1'>
                    <div className='w-2 h-2 bg-gray-400 rounded-full animate-bounce' style={{ animationDelay: '0ms' }} />
                    <div className='w-2 h-2 bg-gray-400 rounded-full animate-bounce' style={{ animationDelay: '150ms' }} />
                    <div className='w-2 h-2 bg-gray-400 rounded-full animate-bounce' style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* ✅ Free plan limit reached — Upgrade CTA */}
        {!isPremium && usage.remaining === 0 && (
          <div className='mx-4 mb-2 p-3 bg-orange-50 border border-orange-200 rounded-xl flex items-center gap-3'>
            <AlertCircle className='w-5 h-5 text-orange-500 flex-shrink-0' />
            <div className='flex-1'>
              <p className='text-sm font-medium text-orange-700'>Daily limit puri thai gai!</p>
              <p className='text-xs text-orange-600'>Kal phirthi {FREE_DAILY_LIMIT} messages malshe, ya Premium upgrade karo unlimited access mate.</p>
            </div>
            <button
              onClick={() => navigate('/ai')}
              className='flex-shrink-0 flex items-center gap-1 text-xs bg-orange-500 text-white px-3 py-1.5 rounded-lg hover:bg-orange-600 transition font-medium'
            >
              <Crown className='w-3 h-3' /> Upgrade
            </button>
          </div>
        )}

        {/* Input Area */}
        <div className='border-t border-gray-200 bg-white px-4 py-3'>
          <div className='max-w-3xl mx-auto'>
            <div className={`flex items-end gap-2 bg-gray-50 border rounded-2xl px-4 py-2 focus-within:bg-white transition
              ${!isPremium && usage.remaining === 0
                ? 'border-red-200 bg-red-50 focus-within:border-red-300'
                : 'border-gray-300 focus-within:border-blue-400'
              }`}>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  !isPremium && usage.remaining === 0
                    ? 'Daily limit puri thai gai. Upgrade karo!'
                    : 'Message QUICK AI... (Enter to send, Shift+Enter for new line)'
                }
                rows={1}
                disabled={loading || (!isPremium && usage.remaining === 0)}
                className='flex-1 bg-transparent resize-none outline-none text-sm text-gray-800 placeholder-gray-400 py-1 max-h-40 disabled:opacity-60'
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || loading || (!isPremium && usage.remaining === 0)}
                className='flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-gradient-to-r from-[#226BFF] to-[#65ADFF] text-white disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition'
              >
                {loading
                  ? <Loader2 className='w-4 h-4 animate-spin' />
                  : <Send className='w-4 h-4' />
                }
              </button>
            </div>
            <p className='text-center text-xs text-gray-400 mt-2'>
              QUICK AI can make mistakes. Verify important information.
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}

export default AiChat