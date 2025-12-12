'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { QUIZ_TYPES, type QuizType } from '@/lib/quiz-types'

export default function HostStartPage() {
  const [hostName, setHostName] = useState('')
  const [quizType, setQuizType] = useState<QuizType>('flag_identification')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/quiz/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostName, quizType }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create quiz')
      }

      router.push(`/host/${data.quiz.code}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create quiz')
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 via-green-50 to-orange-50 dark:from-blue-950 dark:via-green-950 dark:to-orange-950">
      {/* Decorative elements */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute left-10 top-20 text-5xl">🗺️</div>
        <div className="absolute right-20 top-40 text-4xl">🧭</div>
        <div className="absolute left-1/4 bottom-32 text-4xl">🌍</div>
      </div>
      
      <div className="relative z-10 w-full max-w-md rounded-lg bg-white/90 p-8 shadow-xl backdrop-blur-sm dark:bg-zinc-900/90">
        <div className="mb-4 text-center text-5xl">🧭</div>
        <h1 className="mb-2 text-center text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-green-400">
          Start a Quiz
        </h1>
        <p className="mb-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Select a quiz type and create your quiz
        </p>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block mb-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Quiz Type
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {QUIZ_TYPES.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setQuizType(type.id)}
                  disabled={loading}
                  className={`relative rounded-lg border-2 p-4 text-left transition-all hover:scale-105 ${
                    quizType === type.id
                      ? 'border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30'
                      : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-800'
                  } ${loading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                >
                  <div className="mb-2 text-3xl">{type.icon}</div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {type.name}
                  </div>
                  <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {type.description}
                  </div>
                  {quizType === type.id && (
                    <div className="absolute right-2 top-2">
                      <div className="h-4 w-4 rounded-full bg-blue-500 dark:bg-blue-400"></div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label
              htmlFor="hostName"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Your Name
            </label>
            <input
              id="hostName"
              type="text"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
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
            {loading ? 'Creating Quiz...' : 'Create Quiz'}
          </button>
        </form>
      </div>
    </div>
  )
}

