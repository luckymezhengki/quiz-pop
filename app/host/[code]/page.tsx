'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { QUESTIONS_PER_PARTICIPANT } from '@/lib/quiz-questions'

interface Participant {
  id: string
  name: string
  total_score: number
  current_question_index?: number
  questions_completed?: number
}

interface QuizState {
  status: 'waiting' | 'active' | 'completed'
}

export default function HostDashboard() {
  const params = useParams()
  const router = useRouter()
  const code = params.code as string

  const [quiz, setQuiz] = useState<QuizState | null>(null)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!code) return

    // Load initial quiz state
    loadQuizState()

    // Poll for participants and quiz state
    const participantInterval = setInterval(() => {
      loadParticipants()
      loadQuizState()
    }, 2000)

    return () => {
      clearInterval(participantInterval)
    }
  }, [code])

  const loadQuizState = async () => {
    const { data } = await supabase
      .from('quizzes')
      .select('status')
      .eq('code', code)
      .single()

    if (data) {
      setQuiz(data)
      setLoading(false)
    }
  }

  const loadParticipants = async () => {
    const { data: quizData } = await supabase
      .from('quizzes')
      .select('id')
      .eq('code', code)
      .single()

    if (quizData) {
      const { data } = await supabase
        .from('participants')
        .select('id, name, total_score, current_question_index, questions_completed')
        .eq('quiz_id', quizData.id)
        .order('total_score', { ascending: false })

      if (data) {
        setParticipants(data)
      }
    }
  }

  const handleStartQuiz = async () => {
    setProcessing(true)
    try {
      const { data: quizData } = await supabase
        .from('quizzes')
        .select('id')
        .eq('code', code)
        .single()

      if (!quizData) {
        throw new Error('Quiz not found')
      }

      // Update quiz to active
      const { error: updateError } = await supabase
        .from('quizzes')
        .update({ status: 'active' })
        .eq('id', quizData.id)

      if (updateError) {
        throw new Error('Failed to start quiz')
      }

      loadQuizState()
    } catch (error) {
      console.error('Error:', error)
      alert(error instanceof Error ? error.message : 'Failed to start quiz')
    } finally {
      setProcessing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  const isWaiting = quiz?.status === 'waiting'
  const isActive = quiz?.status === 'active'
  const isCompleted = quiz?.status === 'completed'

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-orange-50 p-8 dark:from-blue-950 dark:via-green-950 dark:to-orange-950">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-4xl">🏳️</span>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-green-400">
              Naming of Flags Quiz - Host Dashboard
            </h1>
          </div>
          <div className="rounded-lg bg-white/80 px-4 py-2 text-sm text-zinc-600 shadow-sm backdrop-blur-sm dark:bg-zinc-900/80 dark:text-zinc-400">
            Code: <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{code}</span>
          </div>
        </div>

        {/* Share URL */}
        <div className="mb-6 rounded-lg bg-white/90 p-4 shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
          <div className="mb-2 flex items-center gap-2">
            <span className="text-xl">✈️</span>
            <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
              Share this URL with participants:
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={`${typeof window !== 'undefined' ? window.location.origin : ''}/join/${code}`}
              className="flex-1 rounded-md border border-blue-200 bg-white px-3 py-2 text-sm text-black dark:border-blue-800 dark:bg-zinc-800 dark:text-zinc-50"
            />
            <button
              onClick={() => {
                const url = `${window.location.origin}/join/${code}`
                navigator.clipboard.writeText(url)
                alert('URL copied to clipboard!')
              }}
              className="rounded-md bg-gradient-to-r from-blue-600 to-green-600 px-4 py-2 text-sm font-medium text-white shadow-md transition-all hover:scale-105 hover:shadow-lg dark:from-blue-500 dark:to-green-500"
            >
              Copy
            </button>
          </div>
        </div>

        {/* Participants List */}
        <div className="mb-6 rounded-lg bg-white/90 p-6 shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
          <div className="mb-4 flex items-center gap-2">
            <span className="text-2xl">🌍</span>
            <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
              Participants ({participants.length})
            </h2>
          </div>
          {participants.length === 0 ? (
            <p className="text-zinc-500 dark:text-zinc-400">No participants yet</p>
          ) : (
            <div className="space-y-2">
              {participants.map((p) => {
                const questionsCompleted = p.questions_completed || 0
                const progress = (questionsCompleted / QUESTIONS_PER_PARTICIPANT) * 100
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-md bg-zinc-50 px-4 py-3 dark:bg-zinc-800"
                  >
                    <div className="flex-1">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-medium text-black dark:text-zinc-50">{p.name}</span>
                        <span className="text-sm text-zinc-600 dark:text-zinc-400">
                          {questionsCompleted} / {QUESTIONS_PER_PARTICIPANT} questions
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-green-500 transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <div className="ml-4 text-right">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        Score: <span className="font-bold text-black dark:text-zinc-50">{p.total_score}</span>
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Leaderboard */}
        {participants.length > 0 && (
          <div className="mb-6 rounded-lg bg-white/90 p-6 shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
            <div className="mb-4 flex items-center gap-2">
              <span className="text-2xl">🏆</span>
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
                Leaderboard
              </h2>
            </div>
            <div className="space-y-2">
              {participants.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-md px-4 py-2 ${
                    idx < 3
                      ? 'bg-yellow-50 dark:bg-yellow-900/20'
                      : 'bg-zinc-50 dark:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-zinc-600 dark:text-zinc-400">
                      #{idx + 1}
                    </span>
                    <span className="font-medium text-black dark:text-zinc-50">{p.name}</span>
                  </div>
                  <span className="text-lg font-bold text-black dark:text-zinc-50">
                    {p.total_score} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="rounded-lg bg-white/90 p-6 shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
          {isWaiting && (
            <button
              onClick={handleStartQuiz}
              disabled={processing || participants.length === 0}
              className="w-full rounded-md bg-gradient-to-r from-green-600 to-green-700 px-6 py-3 text-lg font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              {processing
                ? 'Starting...'
                : participants.length === 0
                  ? 'Waiting for participants...'
                  : 'Start Quiz'}
            </button>
          )}
          {isActive && (
            <div className="text-center">
              <div className="mb-4 text-5xl">🎯</div>
              <p className="mb-4 text-lg font-semibold bg-gradient-to-r from-green-600 to-green-700 bg-clip-text text-transparent dark:from-green-400 dark:to-green-500">
                Quiz is Active
              </p>
              <p className="text-zinc-600 dark:text-zinc-400">
                Participants are answering questions at their own pace. Each participant will complete {QUESTIONS_PER_PARTICIPANT} questions.
              </p>
            </div>
          )}
          {isCompleted && (
            <div className="text-center">
              <div className="mb-4 text-5xl">🎉</div>
              <p className="mb-4 text-lg font-semibold bg-gradient-to-r from-green-600 to-green-700 bg-clip-text text-transparent dark:from-green-400 dark:to-green-500">
                Quiz Completed!
              </p>
              <button
                onClick={() => router.push('/host')}
                className="rounded-md bg-gradient-to-r from-zinc-600 to-zinc-700 px-6 py-3 text-lg font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl"
              >
                Create New Quiz
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
