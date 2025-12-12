'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { QUESTION_TIMER_SECONDS, QUESTIONS_PER_PARTICIPANT } from '@/lib/quiz-questions'
import type { QuizQuestion } from '@/lib/quiz-questions'

interface Participant {
  id: string
  name: string
  total_score: number
}

type QuizStatus = 'waiting' | 'active' | 'completed'
type ViewState = 'waiting' | 'question' | 'answer_submitted' | 'completed'

export default function QuizPage() {
  const params = useParams()
  const router = useRouter()
  const code = params.code as string

  const [participantId, setParticipantId] = useState<string | null>(null)
  const [participantName, setParticipantName] = useState<string>('')
  const [quizStatus, setQuizStatus] = useState<QuizStatus>('waiting')
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(-1)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [answerSubmitted, setAnswerSubmitted] = useState(false)
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<number>(0)
  const [viewState, setViewState] = useState<ViewState>('waiting')
  const [leaderboard, setLeaderboard] = useState<Participant[]>([])
  const [questionStartTime, setQuestionStartTime] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [processingNext, setProcessingNext] = useState(false)
  const [questionsCompleted, setQuestionsCompleted] = useState<number>(0)

  useEffect(() => {
    // Get participant ID from sessionStorage
    if (typeof window !== 'undefined') {
      const storedId = sessionStorage.getItem(`participant_${code}`)
      const storedName = sessionStorage.getItem(`participant_name_${code}`)
      if (storedId && storedName) {
        setParticipantId(storedId)
        setParticipantName(storedName)
      } else {
        // Redirect to join page if not joined
        router.push(`/join/${code}`)
        return
      }
    }

    if (!participantId) return

    // Load initial quiz state and participant's current question
    loadQuizState()
    loadParticipantQuestion()

    // Set up Realtime subscription for participants table changes (for real-time score updates)
    let participantsChannel: ReturnType<typeof supabase.channel> | null = null
    
    const setupParticipantsSubscription = async () => {
      const { data: quizData } = await supabase
        .from('quizzes')
        .select('id')
        .eq('code', code)
        .single()

      if (quizData) {
        participantsChannel = supabase
          .channel(`participants:${quizData.id}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'participants',
              filter: `quiz_id=eq.${quizData.id}`,
            },
            async () => {
              loadLeaderboard()
            }
          )
          .subscribe()
      }
    }

    setupParticipantsSubscription()

    return () => {
      if (participantsChannel) {
        supabase.removeChannel(participantsChannel)
      }
    }
  }, [code, router, participantId])

  // Timer countdown
  useEffect(() => {
    if (viewState === 'question' && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            // Time's up - auto-submit if answer selected
            if (selectedAnswer !== null && !answerSubmitted) {
              handleSubmitAnswer(selectedAnswer)
            }
            return 0
          }
          return prev - 1
        })
      }, 1000)

      return () => clearInterval(timer)
    }
  }, [viewState, timeRemaining, selectedAnswer, answerSubmitted])

  const loadQuizState = async () => {
    const { data } = await supabase
      .from('quizzes')
      .select('status')
      .eq('code', code)
      .single()

    if (data) {
      setQuizStatus(data.status)
      // Participants can answer questions even if quiz is waiting (they control their pace)
      // Only show completed state if quiz is actually completed
      if (data.status === 'completed') {
        setViewState('completed')
        loadLeaderboard()
      } else if (data.status === 'active' || data.status === 'waiting') {
        // Quiz is active or waiting - participants can proceed
        // The loadParticipantQuestion will handle loading their current question
      }
    }
  }

  const loadParticipantQuestion = async () => {
    if (!participantId) return

    try {
      const { data: participant } = await supabase
        .from('participants')
        .select('current_question_index, questions_completed, question_sequence')
        .eq('id', participantId)
        .single()

      if (participant) {
        const questionIndex = participant.current_question_index || 0
        const completed = participant.questions_completed || 0
        setQuestionsCompleted(completed)

        // Check if participant has completed all questions
        if (completed >= QUESTIONS_PER_PARTICIPANT) {
          setViewState('completed')
          loadLeaderboard()
          setLoading(false)
          return
        }

        // Load the current question
        if (questionIndex < QUESTIONS_PER_PARTICIPANT) {
          await loadQuestionForIndex()
        } else {
          setViewState('completed')
          loadLeaderboard()
        }
      }
      setLoading(false)
    } catch (error) {
      console.error('Error loading participant question:', error)
      setLoading(false)
    }
  }

  const loadQuestionForIndex = async () => {
    if (!participantId) return

    try {
      const response = await fetch(`/api/quiz/${code}/participant/next-question`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participantId }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.completed) {
          setViewState('completed')
          loadLeaderboard()
          return
        }
        throw new Error(data.error || 'Failed to load question')
      }

      if (data.completed) {
        setViewState('completed')
        loadLeaderboard()
        return
      }

      setCurrentQuestion(data.question)
      setCurrentQuestionIndex(data.questionIndex)
      setSelectedAnswer(null)
      setAnswerSubmitted(false)
      setIsCorrect(null)
      setViewState('question')
      setQuestionStartTime(Date.now())
      setTimeRemaining(QUESTION_TIMER_SECONDS)
      setQuestionsCompleted(data.questionIndex + 1)
    } catch (error) {
      console.error('Error loading question:', error)
    }
  }

  const loadLeaderboard = async () => {
    const { data: quizData } = await supabase
      .from('quizzes')
      .select('id')
      .eq('code', code)
      .single()

    if (quizData) {
      const { data } = await supabase
        .from('participants')
        .select('id, name, total_score')
        .eq('quiz_id', quizData.id)
        .order('total_score', { ascending: false })

      if (data) {
        setLeaderboard(data)
      }
    }
  }

  const handleSubmitAnswer = async (answerIndex: number) => {
    if (!participantId || answerSubmitted || !currentQuestion || currentQuestionIndex < 0) return

    const responseTime = Date.now() - questionStartTime

    try {
      const response = await fetch(`/api/quiz/${code}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          questionIndex: currentQuestionIndex,
          answer: answerIndex,
          responseTimeMs: responseTime,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit answer')
      }

      setAnswerSubmitted(true)
      setSelectedAnswer(answerIndex)
      setIsCorrect(data.isCorrect)
      
      // Check if quiz is completed
      if (data.completed) {
        setViewState('completed')
        loadLeaderboard()
      } else {
        setViewState('answer_submitted')
        // Reload leaderboard to show updated scores
        loadLeaderboard()
      }
    } catch (error) {
      console.error('Error submitting answer:', error)
      alert(error instanceof Error ? error.message : 'Failed to submit answer')
    }
  }

  const handleNextQuestion = async () => {
    if (!participantId || processingNext) return

    setProcessingNext(true)
    try {
      // Reload participant state to get updated question index, then load question
      await loadParticipantQuestion()
    } catch (error) {
      console.error('Error loading next question:', error)
    } finally {
      setProcessingNext(false)
    }
  }

  const handleAnswerClick = (index: number) => {
    if (answerSubmitted || timeRemaining === 0) return
    setSelectedAnswer(index)
    handleSubmitAnswer(index)
  }

  if (!participantId || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-orange-50 p-8 dark:from-blue-950 dark:via-green-950 dark:to-orange-950">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🏳️</span>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-green-400">
              Naming of Flags Quiz
            </h1>
          </div>
          <div className="rounded-lg bg-white/80 px-4 py-2 text-sm text-zinc-600 shadow-sm backdrop-blur-sm dark:bg-zinc-900/80 dark:text-zinc-400">
            {participantName}
          </div>
        </div>

        {/* Waiting State - This should rarely show as questions load automatically */}
        {viewState === 'waiting' && (
          <div className="rounded-lg bg-white/90 p-8 text-center shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
            <div className="mb-4 text-6xl">⏳</div>
            <h2 className="mb-4 text-2xl font-semibold text-black dark:text-zinc-50">
              Loading your questions...
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400">
              Preparing your personalized flag quiz.
            </p>
          </div>
        )}

        {/* Question State */}
        {viewState === 'question' && currentQuestion && (
          <div className="space-y-6">
            {/* Timer and Progress */}
            <div className="rounded-lg bg-white/90 p-4 shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">
                  <span>🏳️</span>
                  <span>Question {currentQuestionIndex + 1} of {QUESTIONS_PER_PARTICIPANT}</span>
                </div>
                <div
                  className={`text-lg font-bold ${
                    timeRemaining <= 5 ? 'text-red-600 dark:text-red-400' : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  ⏱️ {timeRemaining}s
                </div>
              </div>
            </div>

            {/* Question */}
            <div className="rounded-lg bg-white/90 p-6 shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
              {/* Flag Image */}
              {currentQuestion.flagImageUrl && (
                <div className="mb-6 flex justify-center">
                  <div className="relative rounded-lg border-2 border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-800">
                    <img
                      src={currentQuestion.flagImageUrl}
                      alt="Country flag"
                      className="h-48 w-auto rounded shadow-lg"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.style.display = 'none'
                      }}
                    />
                  </div>
                </div>
              )}
              <h2 className="mb-6 text-2xl font-semibold text-black dark:text-zinc-50">
                {currentQuestion.question}
              </h2>
              <div className="space-y-3">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedAnswer === idx
                  const isCorrectAnswer = answerSubmitted && idx === currentQuestion.correctAnswer
                  const isWrong = answerSubmitted && isSelected && idx !== currentQuestion.correctAnswer
                  const isDisabled = answerSubmitted || timeRemaining === 0

                  return (
                    <button
                      key={idx}
                      onClick={() => handleAnswerClick(idx)}
                      disabled={isDisabled}
                      className={`w-full rounded-lg border-2 p-4 text-left transition-all ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800'
                      } ${
                        isCorrectAnswer
                          ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                          : isWrong
                            ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                            : ''
                      } ${
                        isDisabled ? 'cursor-not-allowed opacity-60' : 'hover:border-zinc-400 dark:hover:border-zinc-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-black dark:text-zinc-50">
                          {String.fromCharCode(65 + idx)}. {option}
                        </span>
                        {isCorrectAnswer && (
                          <span className="text-green-600 dark:text-green-400">✓ Correct</span>
                        )}
                        {isWrong && (
                          <span className="text-red-600 dark:text-red-400">✗ Wrong</span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Timer ended without answer - show message and next button */}
              {timeRemaining === 0 && !answerSubmitted && (
                <div className="mt-6 space-y-4">
                  <div className="rounded-lg bg-yellow-50 p-4 text-center dark:bg-yellow-900/20">
                    <div className="mb-2 text-3xl">⏰</div>
                    <p className="text-lg font-semibold text-yellow-800 dark:text-yellow-300">
                      Time's up!
                    </p>
                    <p className="mt-1 text-sm text-yellow-700 dark:text-yellow-400">
                      You didn't select an answer. Click below to continue to the next question.
                    </p>
                  </div>

                  {/* Next Question Button */}
                  {currentQuestionIndex < QUESTIONS_PER_PARTICIPANT - 1 ? (
                    <button
                      onClick={handleNextQuestion}
                      disabled={processingNext}
                      className="w-full rounded-md bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-lg font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                    >
                      {processingNext ? 'Loading...' : 'Next Question'}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setViewState('completed')
                        loadLeaderboard()
                      }}
                      className="w-full rounded-md bg-gradient-to-r from-green-600 to-green-700 px-6 py-3 text-lg font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl"
                    >
                      View Results
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Answer Submitted State */}
        {viewState === 'answer_submitted' && currentQuestion && (
          <div className="space-y-6">
            {/* Show the question with answer feedback */}
            <div className="rounded-lg bg-white/90 p-6 shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
              <div className="mb-4 flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">
                <span>🏳️</span>
                <span>Question {currentQuestionIndex + 1} of {QUESTIONS_PER_PARTICIPANT}</span>
              </div>
              
              {currentQuestion.flagImageUrl && (
                <div className="mb-6 flex justify-center">
                  <div className="relative rounded-lg border-2 border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-800">
                    <img
                      src={currentQuestion.flagImageUrl}
                      alt="Country flag"
                      className="h-48 w-auto rounded shadow-lg"
                    />
                  </div>
                </div>
              )}

              <div className={`mb-4 rounded-lg p-4 text-center ${
                isCorrect 
                  ? 'bg-green-50 dark:bg-green-900/20' 
                  : 'bg-red-50 dark:bg-red-900/20'
              }`}>
                <div className="mb-2 text-3xl">{isCorrect ? '✅' : '❌'}</div>
                <p className={`text-lg font-semibold ${
                  isCorrect 
                    ? 'text-green-800 dark:text-green-300' 
                    : 'text-red-800 dark:text-red-300'
                }`}>
                  {isCorrect ? 'Correct!' : 'Incorrect'}
                </p>
                {!isCorrect && (
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    The correct answer is: {currentQuestion.options[currentQuestion.correctAnswer]}
                  </p>
                )}
              </div>

              {/* Next Question Button */}
              {currentQuestionIndex < QUESTIONS_PER_PARTICIPANT - 1 ? (
                <button
                  onClick={handleNextQuestion}
                  disabled={processingNext}
                  className="w-full rounded-md bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-lg font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                >
                  {processingNext ? 'Loading...' : 'Next Question'}
                </button>
              ) : (
                <button
                  onClick={() => {
                    setViewState('completed')
                    loadLeaderboard()
                  }}
                  className="w-full rounded-md bg-gradient-to-r from-green-600 to-green-700 px-6 py-3 text-lg font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl"
                >
                  View Results
                </button>
              )}
            </div>
          </div>
        )}

        {/* Completed State */}
        {viewState === 'completed' && (
          <div className="space-y-6">
            <div className="rounded-lg bg-gradient-to-r from-green-50 to-blue-50 p-6 text-center shadow-lg dark:from-green-900/20 dark:to-blue-900/20">
              <div className="mb-4 text-6xl">🎉</div>
              <h2 className="mb-2 text-3xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent dark:from-green-400 dark:to-blue-400">
                Quiz Completed!
              </h2>
              <p className="text-green-800 dark:text-green-300">
                You've completed all {QUESTIONS_PER_PARTICIPANT} questions!
              </p>
            </div>

            <div className="rounded-lg bg-white/90 p-6 shadow-lg backdrop-blur-sm dark:bg-zinc-900/90">
              <div className="mb-4 flex items-center gap-2">
                <span className="text-3xl">🏆</span>
                <h2 className="text-2xl font-semibold text-black dark:text-zinc-50">
                  Final Rankings
                </h2>
              </div>
              <div className="space-y-2">
                {leaderboard.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-md px-4 py-3 ${
                      idx < 3
                        ? 'bg-yellow-50 dark:bg-yellow-900/20'
                        : 'bg-zinc-50 dark:bg-zinc-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {idx === 0 && <span className="text-2xl">🏆</span>}
                      {idx === 1 && <span className="text-2xl">🥈</span>}
                      {idx === 2 && <span className="text-2xl">🥉</span>}
                      <span className="text-lg font-bold text-zinc-600 dark:text-zinc-400">
                        #{idx + 1}
                      </span>
                      <span
                        className={`font-medium ${
                          p.id === participantId ? 'text-blue-600 dark:text-blue-400' : 'text-black dark:text-zinc-50'
                        }`}
                      >
                        {p.name} {p.id === participantId && '(You)'}
                      </span>
                    </div>
                    <span className="text-lg font-bold text-black dark:text-zinc-50">
                      {p.total_score} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
