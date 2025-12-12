import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createQuestionFromIdentifier } from '@/lib/quiz-questions'
import type { QuizType } from '@/lib/quiz-types'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params

    // Get quiz
    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select('id, current_question_index, status, question_sequence, quiz_type')
      .eq('code', code)
      .single()

    if (quizError || !quiz) {
      return NextResponse.json(
        { error: 'Quiz not found' },
        { status: 404 }
      )
    }

    const currentIndex = quiz.current_question_index
    const questionSequence = (quiz.question_sequence as string[]) || []
    const quizType = (quiz.quiz_type as QuizType) || 'flag_identification'

    if (questionSequence.length === 0) {
      return NextResponse.json(
        { error: 'Quiz question sequence not found' },
        { status: 500 }
      )
    }

    // If we're starting the quiz (first question)
    if (currentIndex === 0 && quiz.status === 'waiting') {
      // Update quiz to active
      const { error: updateError } = await supabase
        .from('quizzes')
        .update({ status: 'active', current_question_index: 0 })
        .eq('id', quiz.id)

      if (updateError) {
        console.error('Error updating quiz:', updateError)
        return NextResponse.json(
          { error: 'Failed to start quiz' },
          { status: 500 }
        )
      }

      // Broadcast question started
      const channel = supabase.channel(`quiz:${code}`, {
        config: { broadcast: { self: true } },
      })
      
      await new Promise<void>((resolve) => {
        channel.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            resolve()
          }
        })
      })

      const firstQuestion = createQuestionFromIdentifier(quizType, questionSequence[0])

      await channel.send({
        type: 'broadcast',
        event: 'question_started',
        payload: {
          questionIndex: 0,
          question: firstQuestion,
          timestamp: Date.now(),
        },
      })

      await supabase.removeChannel(channel)

      return NextResponse.json({ 
        questionIndex: 0,
        question: firstQuestion,
        isLast: false,
      })
    }

    // If we're moving to next question
    if (currentIndex < questionSequence.length - 1) {
      // Calculate scores for previous question
      await calculateScores(quiz.id, currentIndex)

      const nextIndex = currentIndex + 1

      // Update quiz
      const { error: updateError } = await supabase
        .from('quizzes')
        .update({ current_question_index: nextIndex })
        .eq('id', quiz.id)

      if (updateError) {
        console.error('Error updating quiz:', updateError)
        return NextResponse.json(
          { error: 'Failed to move to next question' },
          { status: 500 }
        )
      }

      // Get leaderboard
      const { data: leaderboard } = await supabase
        .from('participants')
        .select('id, name, total_score')
        .eq('quiz_id', quiz.id)
        .order('total_score', { ascending: false })

      // Broadcast question ended (with results)
      const channel = supabase.channel(`quiz:${code}`, {
        config: { broadcast: { self: true } },
      })
      
      await new Promise<void>((resolve) => {
        channel.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            resolve()
          }
        })
      })

      await channel.send({
        type: 'broadcast',
        event: 'question_ended',
        payload: {
          questionIndex: currentIndex,
          leaderboard: leaderboard || [],
          timestamp: Date.now(),
        },
      })

      // Broadcast next question started
      const nextQuestion = createQuestionFromIdentifier(quizType, questionSequence[nextIndex])

      await channel.send({
        type: 'broadcast',
        event: 'question_started',
        payload: {
          questionIndex: nextIndex,
          question: nextQuestion,
          timestamp: Date.now(),
        },
      })

      await supabase.removeChannel(channel)

      return NextResponse.json({
        questionIndex: nextIndex,
        question: nextQuestion,
        isLast: nextIndex === questionSequence.length - 1,
      })
    }

    // Last question - end quiz
    await calculateScores(quiz.id, currentIndex)

    // Update quiz to completed
    const { error: updateError } = await supabase
      .from('quizzes')
      .update({ status: 'completed' })
      .eq('id', quiz.id)

    if (updateError) {
      console.error('Error updating quiz:', updateError)
      return NextResponse.json(
        { error: 'Failed to complete quiz' },
        { status: 500 }
      )
    }

    // Get final leaderboard
    const { data: leaderboard } = await supabase
      .from('participants')
      .select('id, name, total_score')
      .eq('quiz_id', quiz.id)
      .order('total_score', { ascending: false })

    // Broadcast quiz completed
    const channel = supabase.channel(`quiz:${code}`, {
      config: { broadcast: { self: true } },
    })
    
    await new Promise<void>((resolve) => {
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          resolve()
        }
      })
    })

    await channel.send({
      type: 'broadcast',
      event: 'quiz_completed',
      payload: {
        leaderboard: leaderboard || [],
        timestamp: Date.now(),
      },
    })

    await supabase.removeChannel(channel)

    return NextResponse.json({
      completed: true,
      leaderboard: leaderboard || [],
    })
  } catch (error) {
    console.error('Error in next question API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function calculateScores(quizId: string, questionIndex: number) {
  // Get all correct answers for this question, ordered by response time
  const { data: correctAnswers } = await supabase
    .from('answers')
    .select('id, participant_id, response_time_ms')
    .eq('quiz_id', quizId)
    .eq('question_index', questionIndex)
    .eq('is_correct', true)
    .order('response_time_ms', { ascending: true })
    .limit(3)

  if (!correctAnswers || correctAnswers.length === 0) {
    return
  }

  // Award points: 1st = 3, 2nd = 2, 3rd = 1
  const points = [3, 2, 1]

  for (let i = 0; i < correctAnswers.length; i++) {
    const answer = correctAnswers[i]
    const pointsAwarded = points[i]

    // Update answer with points
    await supabase
      .from('answers')
      .update({ points_awarded: pointsAwarded })
      .eq('id', answer.id)

    // Update participant total score
    const { data: participant } = await supabase
      .from('participants')
      .select('total_score')
      .eq('id', answer.participant_id)
      .single()

    if (participant) {
      await supabase
        .from('participants')
        .update({ total_score: participant.total_score + pointsAwarded })
        .eq('id', answer.participant_id)
    }
  }
}

