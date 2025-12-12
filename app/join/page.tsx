'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function JoinCodePage() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const trimmedCode = code.trim()
    if (!trimmedCode) {
      setError('Please enter a quiz code')
      return
    }

    // Redirect to the join page with the code
    router.push(`/join/${trimmedCode}`)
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
        <div className="mb-4 text-center text-5xl">🎫</div>
        <h1 className="mb-2 text-center text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-green-400">
          Join Quiz
        </h1>
        <p className="mb-6 text-center text-zinc-600 dark:text-zinc-400">
          Enter the quiz code to join
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="code"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Quiz Code
            </label>
            <input
              id="code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              className="mt-1 w-full rounded-md border border-blue-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-blue-600 dark:bg-zinc-800 dark:text-zinc-50 dark:focus:border-blue-400 dark:focus:ring-blue-400"
              placeholder="Enter quiz code"
              autoFocus
            />
          </div>
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}
          <button
            type="submit"
            className="w-full rounded-md bg-gradient-to-r from-blue-600 to-green-600 px-4 py-2 font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl dark:from-blue-500 dark:to-green-500"
          >
            Continue
          </button>
        </form>
      </div>
    </div>
  )
}

