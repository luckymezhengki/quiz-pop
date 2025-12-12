'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function JoinPage() {
  const params = useParams()
  const router = useRouter()
  const code = params.code as string

  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [quizExists, setQuizExists] = useState<boolean | null>(null)

  useEffect(() => {
    // Check if quiz exists
    const checkQuiz = async () => {
      const { data } = await supabase
        .from('quizzes')
        .select('id')
        .eq('code', code)
        .single()

      setQuizExists(!!data)
    }

    if (code) {
      checkQuiz()
    }
  }, [code])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`/api/quiz/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to join quiz')
      }

      // Store participant ID in sessionStorage
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(`participant_${code}`, data.participant.id)
        sessionStorage.setItem(`participant_name_${code}`, name.trim())
      }

      router.push(`/quiz/${code}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join quiz')
      setLoading(false)
    }
  }

  if (quizExists === null) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (quizExists === false) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 via-green-50 to-orange-50 dark:from-blue-950 dark:via-green-950 dark:to-orange-950">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute left-10 top-20 text-5xl">🌍</div>
          <div className="absolute right-20 top-40 text-4xl">❌</div>
        </div>
        <div className="relative z-10 w-full max-w-md rounded-lg bg-white/90 p-8 shadow-xl backdrop-blur-sm dark:bg-zinc-900/90">
          <div className="mb-4 text-center text-5xl">❌</div>
          <h1 className="mb-4 text-center text-2xl font-bold text-red-600 dark:text-red-400">
            Quiz Not Found
          </h1>
          <p className="mb-6 text-center text-zinc-600 dark:text-zinc-400">
            The quiz code you entered does not exist.
          </p>
          <button
            onClick={() => router.push('/')}
            className="w-full rounded-md bg-gradient-to-r from-zinc-600 to-zinc-700 px-4 py-2 font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl"
          >
            Go Home
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 via-green-50 to-orange-50 dark:from-blue-950 dark:via-green-950 dark:to-orange-950">
      {/* Decorative elements */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute left-10 top-20 text-5xl">✈️</div>
        <div className="absolute right-20 top-40 text-4xl">🌍</div>
        <div className="absolute left-1/4 bottom-32 text-4xl">🧳</div>
      </div>
      
      <div className="relative z-10 w-full max-w-md rounded-lg bg-white/90 p-8 shadow-xl backdrop-blur-sm dark:bg-zinc-900/90">
        <div className="mb-4 text-center text-5xl">✈️</div>
        <h1 className="mb-2 text-center text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-green-400">
          Join Quiz
        </h1>
        <p className="mb-6 text-center text-zinc-600 dark:text-zinc-400">
          Enter your name to join the flag quiz
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Your Name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 w-full rounded-md border border-blue-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-blue-600 dark:bg-zinc-800 dark:text-zinc-50 dark:focus:border-blue-400 dark:focus:ring-blue-400"
              placeholder="Enter your name"
              disabled={loading}
            />
          </div>
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-gradient-to-r from-blue-600 to-green-600 px-4 py-2 font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 dark:from-blue-500 dark:to-green-500"
          >
            {loading ? 'Joining...' : 'Join Quiz'}
          </button>
        </form>
      </div>
    </div>
  )
}

