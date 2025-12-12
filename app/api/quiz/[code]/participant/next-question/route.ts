import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createQuestionFromIdentifier } from '@/lib/quiz-questions'
import { QUESTIONS_PER_PARTICIPANT } from '@/lib/quiz-questions'
import type { QuizType } from '@/lib/quiz-types'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { participantId } = await request.json()
    const { code } = await params

    if (!participantId) {
      return NextResponse.json(
        { error: 'Participant ID is required' },
        { status: 400 }
      )
    }

    // Get quiz
    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select('id, status, quiz_type')
      .eq('code', code)
      .single()

    if (quizError || !quiz) {
      return NextResponse.json(
        { error: 'Quiz not found' },
        { status: 404 }
      )
    }

    // Get participant
    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .select('id, current_question_index, question_sequence, questions_completed')
      .eq('id', participantId)
      .eq('quiz_id', quiz.id)
      .single()

    if (participantError || !participant) {
      return NextResponse.json(
        { error: 'Participant not found' },
        { status: 404 }
      )
    }

    // Check if participant has completed all questions
    if (participant.questions_completed >= QUESTIONS_PER_PARTICIPANT) {
      return NextResponse.json({
        completed: true,
        message: 'All questions completed',
      })
    }

    // Get current question index
    const currentIndex = participant.current_question_index || 0

    // Check if we've reached the limit
    if (currentIndex >= QUESTIONS_PER_PARTICIPANT) {
      // Mark as completed
      await supabase
        .from('participants')
        .update({ questions_completed: QUESTIONS_PER_PARTICIPANT })
        .eq('id', participantId)

      return NextResponse.json({
        completed: true,
        message: 'All questions completed',
      })
    }

    // Get the question identifier for the current question
    const questionSequence = participant.question_sequence as string[] || []
    if (currentIndex >= questionSequence.length) {
      return NextResponse.json(
        { error: 'Question sequence exhausted' },
        { status: 400 }
      )
    }

    const quizType = (quiz.quiz_type as QuizType) || 'flag_identification'
    const questionIdentifier = questionSequence[currentIndex]
    const question = createQuestionFromIdentifier(quizType, questionIdentifier)

    // Return the current question without incrementing (increment happens after answer is submitted)
    // The question index represents which question they're currently viewing/answering

    return NextResponse.json({
      questionIndex: currentIndex,
      question,
      isLast: currentIndex >= QUESTIONS_PER_PARTICIPANT - 1,
      questionsRemaining: QUESTIONS_PER_PARTICIPANT - currentIndex,
    })
  } catch (error) {
    console.error('Error in participant next question API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

