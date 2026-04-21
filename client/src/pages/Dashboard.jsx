import React, { useEffect, useState, useCallback } from 'react'
import { Gem, Sparkles, FileText, Hash, Image, Scissors, RefreshCw, Loader2, TrendingUp, SquarePen } from 'lucide-react'
import { Protect, useAuth, useUser } from '@clerk/clerk-react'
import axios from 'axios'
import toast from 'react-hot-toast'

const BASE = 'http://localhost:3000'

// Section config — color, icon, label
const SECTION_CONFIG = {
  'Write Article':   { color: 'text-blue-600',   bg: 'bg-blue-50',   border: 'border-blue-200',   badge: 'bg-blue-100 text-blue-700',   Icon: SquarePen  },
  'Blog Titles':     { color: 'text-purple-600',  bg: 'bg-purple-50', border: 'border-purple-200', badge: 'bg-purple-100 text-purple-700', Icon: Hash       },
  'Generate Images': { color: 'text-green-600',   bg: 'bg-green-50',  border: 'border-green-200',  badge: 'bg-green-100 text-green-700',  Icon: Image      },
  'Review Resume':   { color: 'text-teal-600',    bg: 'bg-teal-50',   border: 'border-teal-200',   badge: 'bg-teal-100 text-teal-700',   Icon: FileText   },
  'Remove Object':   { color: 'text-red-500',     bg: 'bg-red-50',    border: 'border-red-200',    badge: 'bg-red-100 text-red-600',     Icon: Scissors   },
}

const getConfig = (section) => SECTION_CONFIG[section] || {
  color: 'text-gray-600', bg: 'bg-gray-50', border: 'border-gray-200',
  badge: 'bg-gray-100 text-gray-700', Icon: Sparkles,
}

const formatDate = (dateStr) => {
  const d = new Date(dateStr)
  const now = new Date()
  const diffMs = now - d
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)
  if (diffMins < 1) return 'Haju haju'
  if (diffMins < 60) return `${diffMins} minute pehla`
  if (diffHours < 24) return `${diffHours} kaka pehla`
  if (diffDays === 1) return 'Kale'
  if (diffDays < 7) return `${diffDays} din pehla`
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const Dashboard = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const { userId } = useAuth()
  const { user } = useUser()

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (!userId) return
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    try {
      const { data: res } = await axios.get(`${BASE}/api/dashboard/${userId}`)
      if (res.success) setData(res)
    } catch {
      toast.error('Dashboard data load karvama error avyo')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [userId])

  useEffect(() => { fetchDashboard() }, [fetchDashboard])

  const breakdown = data?.breakdown || {}
  const breakdownItems = [
    { label: 'Articles',      count: breakdown.articles      || 0, Icon: SquarePen, color: 'from-blue-400 to-blue-600'    },
    { label: 'Blog Titles',   count: breakdown.blogTitles    || 0, Icon: Hash,      color: 'from-purple-400 to-purple-600' },
    { label: 'Images',        count: breakdown.images        || 0, Icon: Image,     color: 'from-green-400 to-green-600'   },
    { label: 'Resume Reviews',count: breakdown.resumeReviews || 0, Icon: FileText,  color: 'from-teal-400 to-teal-600'    },
  ]

  return (
    <div className='h-full overflow-y-auto p-6 text-slate-700'>

      {/* Welcome */}
      {user && (
        <p className='text-sm text-gray-400 mb-5'>
          <span className='font-medium text-gray-600'>{user.firstName || 'User'}</span> 👋
        </p>
      )}

      {/* Top stat cards */}
      <div className='flex flex-wrap gap-4 mb-6'>

        {/* Total Creations */}
        <div className='flex justify-between items-center w-72 p-4 px-6 bg-white rounded-xl border border-gray-200 shadow-sm'>
          <div>
            <p className='text-sm text-gray-500'>Total Creations</p>
            {loading
              ? <div className='h-7 w-12 bg-gray-100 animate-pulse rounded mt-1' />
              : <h2 className='text-2xl font-bold text-slate-700'>{data?.totalCreations ?? 0}</h2>
            }
          </div>
          <div className='w-10 h-10 rounded-lg bg-gradient-to-br from-[#3588F2] to-[#0BB0D7] flex justify-center items-center'>
            <Sparkles className='w-5 text-white' />
          </div>
        </div>

        {/* Active Plan */}
        <div className='flex justify-between items-center w-72 p-4 px-6 bg-white rounded-xl border border-gray-200 shadow-sm'>
          <div>
            <p className='text-sm text-gray-500'>Active Plan</p>
            <h2 className='text-2xl font-bold text-slate-700'>
              <Protect plan='premium' fallback='Free'>Premium</Protect>
            </h2>
          </div>
          <div className='w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF61C5] to-[#9E53EE] flex justify-center items-center'>
            <Gem className='w-5 text-white' />
          </div>
        </div>
      </div>

      {/* Breakdown mini cards */}
      {!loading && data && (
        <div className='flex flex-wrap gap-3 mb-6'>
          {breakdownItems.map(({ label, count, Icon, color }) => (
            <div key={label} className='flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm'>
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center`}>
                <Icon className='w-4 h-4 text-white' />
              </div>
              <div>
                <p className='text-lg font-bold text-slate-700 leading-none'>{count}</p>
                <p className='text-xs text-gray-400 mt-0.5'>{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recent Creations header */}
      <div className='flex items-center justify-between mb-3'>
        <div className='flex items-center gap-2'>
          <TrendingUp className='w-4 h-4 text-gray-400' />
          <p className='font-medium text-gray-700'>Recent Creations</p>
          {!loading && data && (
            <span className='text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full'>
              {data.recentCreations.length}
            </span>
          )}
        </div>
        <button
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
          className='flex items-center gap-1.5 text-xs text-gray-400 hover:text-blue-500 transition disabled:opacity-50'
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className='space-y-3'>
          {[1,2,3,4].map(i => (
            <div key={i} className='bg-white border border-gray-200 rounded-xl p-4 animate-pulse'>
              <div className='flex justify-between items-center'>
                <div className='space-y-2 flex-1'>
                  <div className='h-4 bg-gray-100 rounded w-3/4' />
                  <div className='h-3 bg-gray-100 rounded w-1/3' />
                </div>
                <div className='h-6 w-24 bg-gray-100 rounded-full ml-4' />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && data?.recentCreations?.length === 0 && (
        <div className='flex flex-col items-center justify-center py-16 gap-4 text-gray-400'>
          <div className='w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-50 to-purple-50 border-2 border-dashed border-blue-200 flex items-center justify-center'>
            <Sparkles className='w-7 h-7 text-blue-300' />
          </div>
          <div className='text-center'>
            <p className='text-sm font-medium text-gray-500'>Haju koi creation nathi</p>
            <p className='text-xs text-gray-400 mt-1'>Article, Blog Titles, Images generate karo — ahi show thashhe</p>
          </div>
        </div>
      )}

      {/* Creations list */}
      {!loading && data?.recentCreations?.length > 0 && (
        <div className='space-y-2.5 max-w-4xl'>
          {data.recentCreations.map((item) => {
            const cfg = getConfig(item.section)
            const { Icon } = cfg
            return (
              <div
                key={item._id}
                className={`bg-white border ${cfg.border} rounded-xl p-4 hover:shadow-sm transition-shadow`}
              >
                <div className='flex items-start justify-between gap-4'>
                  <div className='flex items-start gap-3 flex-1 min-w-0'>
                    {/* Icon */}
                    <div className={`w-8 h-8 rounded-lg ${cfg.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                      <Icon className={`w-4 h-4 ${cfg.color}`} />
                    </div>
                    {/* Prompt + meta */}
                    <div className='flex-1 min-w-0'>
                      <p className='text-sm font-medium text-slate-700 truncate'>{item.prompt}</p>
                      <p className='text-xs text-gray-400 mt-0.5'>{item.section} · {formatDate(item.createdAt)}</p>
                    </div>
                  </div>
                  {/* Badge */}
                  <span className={`text-xs px-3 py-1 rounded-full font-medium flex-shrink-0 ${cfg.badge}`}>
                    {item.section}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Dashboard