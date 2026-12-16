import { lazy, Suspense } from 'react'
import { LoadingState } from '@/components/common/PageState'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import LoginPage from '@/pages/auth/LoginPage'
import AppLayout from '@/layouts/AppLayout'

const StudentDashboardPage = lazy(() => import('@/pages/student/StudentDashboardPage'))
const CoursesPage = lazy(() => import('@/pages/student/CoursesPage'))
const CourseDetailPage = lazy(() => import('@/pages/student/CourseDetailPage'))
const AiPage = lazy(() => import('@/pages/student/AiPage'))
const SummaryPage = lazy(() => import('@/pages/student/SummaryPage'))
const QuizPage = lazy(() => import('@/pages/student/QuizPage'))
const ResultsPage = lazy(() => import('@/pages/student/ResultsPage'))
const TeacherDashboardPage = lazy(() => import('@/pages/teacher/TeacherDashboardPage'))
const TeacherCoursesPage = lazy(() => import('@/pages/teacher/TeacherCoursesPage'))
const TeacherResultsPage = lazy(() => import('@/pages/teacher/TeacherResultsPage'))
function Protected({ role, children }: { role?: 'STUDENT' | 'TEACHER'; children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading)
    return <main className="grid min-h-svh place-items-center text-muted-foreground">Chargement…</main>
  if (!user) return <Navigate to="/connexion" replace />
  if (role && user.role !== role)
    return (
      <Navigate
        to={user.role === 'TEACHER' ? '/enseignant/tableau-de-bord' : '/etudiant/tableau-de-bord'}
        replace
      />
    )
  return <>{children}</>
}

export default function App() {
  const { user, loading } = useAuth()
  if (loading)
    return (
      <main className="grid min-h-svh place-items-center" role="status">
        Ouverture de votre espace…
      </main>
    )
  return (
    <Suspense fallback={<LoadingState />}>
      <Routes>
        <Route
          path="/connexion"
          element={
            user ? (
              <Navigate
                to={user.role === 'TEACHER' ? '/enseignant/tableau-de-bord' : '/etudiant/tableau-de-bord'}
                replace
              />
            ) : (
              <LoginPage />
            )
          }
        />
        <Route
          element={
            <Protected>
              <AppLayout />
            </Protected>
          }
        >
          <Route path="/etudiant" element={<Navigate to="/etudiant/tableau-de-bord" replace />} />
          <Route
            path="/etudiant/tableau-de-bord"
            element={
              <Protected role="STUDENT">
                <StudentDashboardPage />
              </Protected>
            }
          />
          <Route
            path="/etudiant/cours"
            element={
              <Protected role="STUDENT">
                <CoursesPage />
              </Protected>
            }
          />
          <Route
            path="/etudiant/cours/:id"
            element={
              <Protected role="STUDENT">
                <CourseDetailPage />
              </Protected>
            }
          />
          <Route
            path="/etudiant/assistant"
            element={
              <Protected role="STUDENT">
                <AiPage />
              </Protected>
            }
          />
          <Route
            path="/etudiant/fiches"
            element={
              <Protected role="STUDENT">
                <SummaryPage />
              </Protected>
            }
          />
          <Route
            path="/etudiant/quiz"
            element={
              <Protected role="STUDENT">
                <QuizPage />
              </Protected>
            }
          />
          <Route
            path="/etudiant/resultats"
            element={
              <Protected role="STUDENT">
                <ResultsPage />
              </Protected>
            }
          />
          <Route path="/enseignant" element={<Navigate to="/enseignant/tableau-de-bord" replace />} />
          <Route
            path="/enseignant/tableau-de-bord"
            element={
              <Protected role="TEACHER">
                <TeacherDashboardPage />
              </Protected>
            }
          />
          <Route
            path="/enseignant/cours"
            element={
              <Protected role="TEACHER">
                <TeacherCoursesPage />
              </Protected>
            }
          />
          <Route
            path="/enseignant/resultats"
            element={
              <Protected role="TEACHER">
                <TeacherResultsPage />
              </Protected>
            }
          />
        </Route>
        <Route
          path="*"
          element={
            <Navigate
              to={
                user
                  ? user.role === 'TEACHER'
                    ? '/enseignant/tableau-de-bord'
                    : '/etudiant/tableau-de-bord'
                  : '/connexion'
              }
              replace
            />
          }
        />
      </Routes>
    </Suspense>
  )
}
