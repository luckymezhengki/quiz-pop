import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateQuestionSequence } from '@/lib/countries'
import { generatePBBQuestionSequence } from '@/lib/pbb-questions'
import { QUESTIONS_PER_PARTICIPANT } from '@/lib/quiz-questions'
import type { QuizType } from '@/lib/quiz-types'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { name } = await request.json()
    const { code } = await params

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      )
    }

    // Check if quiz exists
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

    // Check if name is already taken in this quiz
    const { data: existing } = await supabase
      .from('participants')
      .select('id')
      .eq('quiz_id', quiz.id)
      .eq('name', name.trim())
      .single()

    if (existing) {
      return NextResponse.json(
        { error: 'Name is already taken in this quiz' },
        { status: 409 }
      )
    }

    // Generate question sequence for this participant based on quiz type
    const quizType = (quiz.quiz_type as QuizType) || 'flag_identification'
    const questionSequence =
      quizType === 'pbb_edition'
        ? generatePBBQuestionSequence(QUESTIONS_PER_PARTICIPANT)
        : generateQuestionSequence(QUESTIONS_PER_PARTICIPANT)

    // Create participant with question sequence
    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .insert({
        quiz_id: quiz.id,
        name: name.trim(),
        total_score: 0,
        current_question_index: 0,
        question_sequence: questionSequence,
        questions_completed: 0,
      })
      .select()
      .single()

    if (participantError) {
      console.error('Error creating participant:', participantError)
      const errorMessage = participantError.message || JSON.stringify(participantError)
      
      // Check if error is about missing columns
      if (participantError.message?.includes('column') || 
          participantError.code === '42703' || 
          participantError.code === 'PGRST116' ||
          participantError.message?.includes('does not exist')) {
        return NextResponse.json(
          { 
            error: 'Database schema error: The participants table is missing required columns. Please ensure current_question_index, question_sequence, and questions_completed columns exist.',
            details: errorMessage
          },
          { status: 500 }
        )
      }
      
      return NextResponse.json(
        { error: `Failed to join quiz: ${errorMessage}` },
        { status: 500 }
      )
    }

    return NextResponse.json({ participant })
  } catch (error) {
    console.error('Error in join quiz API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

