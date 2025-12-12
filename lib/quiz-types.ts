export type QuizType = 'flag_identification' | 'pbb_edition'

export interface QuizTypeConfig {
  id: QuizType
  name: string
  description: string
  icon: string
}

export const QUIZ_TYPES: QuizTypeConfig[] = [
  {
    id: 'flag_identification',
    name: 'Flag Identification',
    description: 'Test your knowledge of world flags',
    icon: '🗺️',
  },
  {
    id: 'pbb_edition',
    name: 'Pinoy Big Brother Edition',
    description: 'Questions about Pinoy Big Brother show',
    icon: '📺',
  },
]

export function getQuizTypeConfig(quizType: QuizType): QuizTypeConfig {
  const config = QUIZ_TYPES.find((t) => t.id === quizType)
  if (!config) {
    throw new Error(`Invalid quiz type: ${quizType}`)
  }
  return config
}

export function isValidQuizType(quizType: string): quizType is QuizType {
  return QUIZ_TYPES.some((t) => t.id === quizType)
}

