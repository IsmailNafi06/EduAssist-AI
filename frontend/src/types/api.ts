export type Role = 'TEACHER' | 'STUDENT'

export interface User {
  id: number
  fullName: string
  email: string
  role: Role
}

export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: User
}

export interface Course {
  id: number
  title: string
  description: string
  subject: string
  teacherId: number
  teacherName: string
  hasDocument: boolean
  createdAt: string
  updatedAt: string
}

export interface ResultRow {
  id: number
  quizId: number
  quizTitle: string
  courseId: number
  courseTitle: string
  subject: string
  studentId: number
  studentName: string
  score: number
  correctAnswers: number
  totalQuestions: number
  completedAt: string
}

export interface StudentDashboard {
  availableCourses: number
  completedQuizzes: number
  averageScore: number | null
  bestScore: number | null
  recentResults: ResultRow[]
  scoreHistory: { quizId: number; completedAt: string; score: number }[]
  bySubject: { subject: string; completedQuizzes: number; averageScore: number }[]
  subjectsToReview: string[]
}

export interface TeacherDashboard {
  ownedCourses: number
  distinctStudents: number
  completedQuizzes: number
  averageScore: number | null
  byCourse: {
    courseId: number
    courseTitle: string
    completedQuizzes: number
    distinctStudents: number
    averageScore: number | null
  }[]
  recentResults: ResultRow[]
}

export interface ChatResponse {
  courseId: number
  answer: string
  foundInCourse: boolean
  additionalKnowledge: string
  partialCoverage: boolean
}

export interface SummaryResponse {
  courseId: number
  detailLevel: 'SHORT' | 'STANDARD' | 'DETAILED'
  markdown: string
  partialCoverage: boolean
  sectionsUsed: number
  totalSections: number
}

export interface QuizQuestion {
  id: number
  statement: string
  options: string[]
}

export interface QuizView {
  id: number
  title: string
  courseId: number
  createdAt: string
  completed: boolean
  questions: QuizQuestion[]
}

export interface QuizItem {
  id: number
  title: string
  courseId: number
  createdAt: string
  questionCount: number
  completed: boolean
}

export interface QuizCorrection {
  questionId: number
  statement: string
  options: string[]
  selectedAnswerIndex: number
  correctAnswerIndex: number
  correct: boolean
  explanation: string
}

export interface QuizResult {
  id: number
  quizId: number
  score: number
  totalQuestions: number
  correctAnswers: number
  completedAt: string
  corrections: QuizCorrection[]
}
