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
    const { participantId, questionIndex, answer, responseTimeMs } = await request.json()
    const { code } = await params

    if (
      !participantId || 
      typeof questionIndex !== 'number' || 
      questionIndex < 0 ||
      typeof answer !== 'number' || 
      answer < 0 ||
      typeof responseTimeMs !== 'number' || 
      responseTimeMs < 0
    ) {
      return NextResponse.json(
        { error: 'Missing required fields' },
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

    // Allow answering if quiz is active or waiting (participants control their own pace)
    if (quiz.status === 'completed') {
      return NextResponse.json(
        { error: 'Quiz is completed' },
        { status: 400 }
      )
    }

    // Verify participant exists and get their question sequence
    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .select('id, question_sequence')
      .eq('id', participantId)
      .eq('quiz_id', quiz.id)
      .single()

    if (participantError || !participant) {
      return NextResponse.json(
        { error: 'Participant not found' },
        { status: 404 }
      )
    }

    // Check if question index is valid for this participant
    const questionSequence = participant.question_sequence as string[] || []
    if (questionIndex < 0 || questionIndex >= questionSequence.length || questionIndex >= QUESTIONS_PER_PARTICIPANT) {
      return NextResponse.json(
        { error: 'Invalid question index' },
        { status: 400 }
      )
    }

    // Get the question identifier for this question
    const questionIdentifier = questionSequence[questionIndex]
    if (!questionIdentifier) {
      return NextResponse.json(
        { error: 'Question not found in sequence' },
        { status: 400 }
      )
    }

    // Generate the question to check the correct answer
    const quizType = (quiz.quiz_type as QuizType) || 'flag_identification'
    const question = createQuestionFromIdentifier(quizType, questionIdentifier)
    const isCorrect = question.correctAnswer === parseInt(answer.toString())

    // Check if answer already submitted for this question
    const { data: existingAnswer } = await supabase
      .from('answers')
      .select('id')
      .eq('quiz_id', quiz.id)
      .eq('participant_id', participantId)
      .eq('question_index', questionIndex)
      .single()

    if (existingAnswer) {
      return NextResponse.json(
        { error: 'Answer already submitted' },
        { status: 409 }
      )
    }

    // Award points based on correctness (simplified scoring - correct = 1 point)
    const pointsAwarded = isCorrect ? 1 : 0

    // Insert answer
    const { data: answerRecord, error: answerError } = await supabase
      .from('answers')
      .insert({
        quiz_id: quiz.id,
        participant_id: participantId,
        question_index: questionIndex,
        answer: answer.toString(),
        is_correct: isCorrect,
        response_time_ms: responseTimeMs,
        points_awarded: pointsAwarded,
      })
      .select()
      .single()

    if (answerError) {
      console.error('Error submitting answer:', answerError)
      return NextResponse.json(
        { error: 'Failed to submit answer' },
        { status: 500 }
      )
    }

    // Update participant's total score
    if (isCorrect) {
      const { data: currentParticipant } = await supabase
        .from('participants')
        .select('total_score')
        .eq('id', participantId)
        .single()

      if (currentParticipant) {
        await supabase
          .from('participants')
          .update({ total_score: (currentParticipant.total_score || 0) + pointsAwarded })
          .eq('id', participantId)
      }
    }

    // Increment question index and questions_completed after answering
    const nextIndex = questionIndex + 1
    const newCompleted = questionIndex + 1
    
    await supabase
      .from('participants')
      .update({
        current_question_index: nextIndex,
        questions_completed: newCompleted,
      })
      .eq('id', participantId)

    return NextResponse.json({ 
      answer: answerRecord, 
      isCorrect,
      nextQuestionIndex: nextIndex,
      completed: nextIndex >= QUESTIONS_PER_PARTICIPANT,
    })
  } catch (error) {
    console.error('Error in answer API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

