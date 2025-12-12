// Pinoy Big Brother quiz questions data

export interface PBBQuestion {
  id: string
  question: string
  options: string[]
  correctAnswer: number // index of correct answer
}

export const PBB_QUESTIONS: PBBQuestion[] = [
  {
    id: 'pbb-1',
    question: 'Who was the first Big Winner of Pinoy Big Brother?',
    options: ['Nene Tamayo', 'Keanna Reeves', 'Sam Milby', 'Bea Saw'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-2',
    question: 'Which season introduced the "Big 4" format?',
    options: ['Season 1', 'Season 2', 'Season 3', 'Season 4'],
    correctAnswer: 1,
  },
  {
    id: 'pbb-3',
    question: 'Who hosted Pinoy Big Brother: All In?',
    options: ['Toni Gonzaga', 'Mariel Rodriguez', 'Bianca Gonzalez', 'Robi Domingo'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-4',
    question: 'What is the name of the PBB house located in Quezon City?',
    options: ['Bahay ni Kuya', 'Kuya House', 'Big Brother House', 'PBB House'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-5',
    question: 'Which PBB season had the theme "All In"?',
    options: ['Season 1', 'Season 2', 'Season 3', 'Season 4'],
    correctAnswer: 3,
  },
  {
    id: 'pbb-6',
    question: 'Who won Pinoy Big Brother: Teen Edition 1?',
    options: ['Kim Chiu', 'Gerald Anderson', 'Sam Milby', 'Bea Saw'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-7',
    question: 'What is the catchphrase of Big Brother?',
    options: ['Big Brother is watching', 'Big Brother is here', 'Big Brother is watching you', 'Welcome to Big Brother'],
    correctAnswer: 2,
  },
  {
    id: 'pbb-8',
    question: 'Which celebrity entered as a housemate in PBB: All In?',
    options: ['Vice Ganda', 'Anne Curtis', 'Mariel Rodriguez', 'Toni Gonzaga'],
    correctAnswer: 1,
  },
  {
    id: 'pbb-9',
    question: 'What is the name of the PBB eviction night show?',
    options: ['PBB Eviction', 'Big Night', 'Eviction Night', 'PBB Big Night'],
    correctAnswer: 3,
  },
  {
    id: 'pbb-10',
    question: 'Who won Pinoy Big Brother: Celebrity Edition 1?',
    options: ['Ruben Gonzaga', 'Keanna Reeves', 'Zanjoe Marudo', 'Melissa Ricks'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-11',
    question: 'Which PBB season introduced the "Big 4" concept?',
    options: ['Season 1', 'Season 2', 'Season 3', 'Season 4'],
    correctAnswer: 1,
  },
  {
    id: 'pbb-12',
    question: 'What is the main rule in the PBB house?',
    options: ['No talking', 'No contact with outside', 'Follow Big Brother', 'No secrets'],
    correctAnswer: 2,
  },
  {
    id: 'pbb-13',
    question: 'Who was the Big Winner of PBB: Teen Edition 2?',
    options: ['Gerald Anderson', 'Kim Chiu', 'Sam Milby', 'Melissa Ricks'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-14',
    question: 'Which season had the theme "Double Up"?',
    options: ['Season 1', 'Season 2', 'Season 3', 'Season 4'],
    correctAnswer: 1,
  },
  {
    id: 'pbb-15',
    question: 'What is the name of the PBB diary room?',
    options: ['Diary Room', 'Confession Room', 'Big Brother Room', 'Private Room'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-16',
    question: 'Who won Pinoy Big Brother: Unlimited?',
    options: ['Slater Young', 'Melissa Ricks', 'Ejay Falcon', 'Tommy Esguerra'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-17',
    question: 'Which PBB season introduced celebrity housemates?',
    options: ['Season 1', 'Season 2', 'Season 3', 'Season 4'],
    correctAnswer: 2,
  },
  {
    id: 'pbb-18',
    question: 'What is the name of the PBB eviction process?',
    options: ['Eviction', 'Nomination', 'Voting', 'Elimination'],
    correctAnswer: 1,
  },
  {
    id: 'pbb-19',
    question: 'Who won Pinoy Big Brother: All In?',
    options: ['Daniel Matsunaga', 'Melissa Ricks', 'Ejay Falcon', 'Slater Young'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-20',
    question: 'Which season had the theme "Teen Edition"?',
    options: ['Season 1', 'Season 2', 'Season 3', 'Season 4'],
    correctAnswer: 1,
  },
  {
    id: 'pbb-21',
    question: 'What is the name of the PBB weekly task?',
    options: ['Weekly Challenge', 'Big Task', 'Weekly Task', 'House Task'],
    correctAnswer: 2,
  },
  {
    id: 'pbb-22',
    question: 'Who won Pinoy Big Brother: Teen Edition 3?',
    options: ['Ejay Falcon', 'Melissa Ricks', 'Tommy Esguerra', 'Slater Young'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-23',
    question: 'Which PBB season introduced the "Big 4" format?',
    options: ['Season 1', 'Season 2', 'Season 3', 'Season 4'],
    correctAnswer: 1,
  },
  {
    id: 'pbb-24',
    question: 'What is the name of the PBB nomination process?',
    options: ['Nomination', 'Voting', 'Eviction', 'Elimination'],
    correctAnswer: 0,
  },
  {
    id: 'pbb-25',
    question: 'Who won Pinoy Big Brother: Celebrity Edition 2?',
    options: ['Ruben Gonzaga', 'Zanjoe Marudo', 'Melissa Ricks', 'Keanna Reeves'],
    correctAnswer: 1,
  },
]

// Get a random PBB question
export function getRandomPBBQuestion(): PBBQuestion {
  return PBB_QUESTIONS[Math.floor(Math.random() * PBB_QUESTIONS.length)]
}

// Get a random PBB question by ID
export function getPBBQuestionById(id: string): PBBQuestion | undefined {
  return PBB_QUESTIONS.find((q) => q.id === id)
}

// Get random PBB questions (excluding specified ones)
export function getRandomPBBQuestions(count: number, exclude: string[] = []): PBBQuestion[] {
  const available = PBB_QUESTIONS.filter((q) => !exclude.includes(q.id))
  const shuffled = [...available].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

// Generate a question sequence for PBB quiz
export function generatePBBQuestionSequence(count: number = 10): string[] {
  const shuffled = [...PBB_QUESTIONS].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count).map((q) => q.id)
}

