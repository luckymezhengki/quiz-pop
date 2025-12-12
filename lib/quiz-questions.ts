import { generateQuestion } from './countries'
import { getPBBQuestionById } from './pbb-questions'
import type { QuizType } from './quiz-types'

export interface QuizQuestion {
  question: string
  options: string[]
  correctAnswer: number // index of correct answer
  flagImageUrl?: string // URL to flag image from CDN (optional for non-flag quizzes)
  countryCode?: string // country code for this question
}

// Generate a question from a country code (for flag identification)
export function createQuestionFromCountryCode(countryCode: string): QuizQuestion {
  const q = generateQuestion(countryCode)
  return {
    question: q.question,
    options: q.options,
    correctAnswer: q.correctAnswer,
    flagImageUrl: q.flagImageUrl,
    countryCode: q.countryCode,
  }
}

// Generate a question from a PBB question ID
export function createQuestionFromPBBId(questionId: string): QuizQuestion {
  const pbbQuestion = getPBBQuestionById(questionId)
  if (!pbbQuestion) {
    throw new Error(`PBB question with ID ${questionId} not found`)
  }
  return {
    question: pbbQuestion.question,
    options: pbbQuestion.options,
    correctAnswer: pbbQuestion.correctAnswer,
  }
}

// Generate a question based on quiz type and question identifier
export function createQuestionFromIdentifier(
  quizType: QuizType,
  identifier: string
): QuizQuestion {
  if (quizType === 'pbb_edition') {
    return createQuestionFromPBBId(identifier)
  } else {
    return createQuestionFromCountryCode(identifier)
  }
}

export const QUESTION_TIMER_SECONDS = 10
export const QUESTIONS_PER_PARTICIPANT = 10

