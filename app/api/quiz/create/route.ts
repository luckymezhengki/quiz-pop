import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateQuizCode } from '@/lib/utils'
import { generateQuestionSequence } from '@/lib/countries'
import { generatePBBQuestionSequence } from '@/lib/pbb-questions'
import { QUESTIONS_PER_PARTICIPANT } from '@/lib/quiz-questions'
import { isValidQuizType, type QuizType } from '@/lib/quiz-types'

export async function POST(request: Request) {
  try {
    const { hostName, quizType } = await request.json()

    if (!hostName || typeof hostName !== 'string' || hostName.trim().length === 0) {
      return NextResponse.json(
        { error: 'Host name is required' },
        { status: 400 }
      )
    }

    // Validate and set default quiz type
    const validatedQuizType: QuizType = isValidQuizType(quizType) ? quizType : 'flag_identification'

    // Generate unique quiz code
    let code = generateQuizCode()
    let attempts = 0
    let isUnique = false

    // Ensure code is unique (retry up to 10 times)
    while (!isUnique && attempts < 10) {
      const { data: existing } = await supabase
        .from('quizzes')
        .select('id')
        .eq('code', code)
        .single()

      if (!existing) {
        isUnique = true
      } else {
        code = generateQuizCode()
        attempts++
      }
    }

    if (!isUnique) {
      return NextResponse.json(
        { error: 'Failed to generate unique quiz code' },
        { status: 500 }
      )
    }

    // Generate question sequence for the quiz based on type
    const questionSequence =
      validatedQuizType === 'pbb_edition'
        ? generatePBBQuestionSequence(QUESTIONS_PER_PARTICIPANT)
        : generateQuestionSequence(QUESTIONS_PER_PARTICIPANT)

    // Create quiz
    const { data: quiz, error } = await supabase
      .from('quizzes')
      .insert({
        code,
        host_name: hostName.trim(),
        status: 'waiting',
        current_question_index: 0,
        question_sequence: questionSequence,
        quiz_type: validatedQuizType,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating quiz:', error)
      const errorMessage = error.message || JSON.stringify(error)
      
      // Check if error is about missing column
      if (error.message?.includes('column "question_sequence"') || 
          error.code === '42703' || 
          error.code === 'PGRST116' ||
          error.message?.includes('does not exist')) {
        return NextResponse.json(
          { 
            error: 'Database schema error: The quizzes table is missing the question_sequence column. Please run the migration: ALTER TABLE quizzes ADD COLUMN question_sequence JSONB DEFAULT \'[]\'::jsonb;',
            details: errorMessage
          },
          { status: 500 }
        )
      }
      
      return NextResponse.json(
        { error: `Failed to create quiz: ${errorMessage}` },
        { status: 500 }
      )
    }

    return NextResponse.json({ quiz })
  } catch (error) {
    console.error('Error in create quiz API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

