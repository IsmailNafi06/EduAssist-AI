import { useResource } from '@/lib/useResource'
import { DashboardHeader, ScoreBar, scoreLabel } from '@/components/common/Dashboard'
import { Link } from 'react-router-dom'
import { BookOpen, GraduationCap, Trophy, Users, Award } from 'lucide-react'

import type { TeacherDashboard } from '@/types/api'
import { ErrorState, LoadingState } from '@/components/common/PageState'

export default function TeacherDashboardPage() {
  const { data, pending, error, reload } = useResource<TeacherDashboard>('/dashboard/teacher', true)
  if (error) return <ErrorState message={error} retry={reload} />
  if (!data) return <LoadingState />
  return (
    <div>
      <DashboardHeader
        pending={pending}
        reload={reload}
        cards={[
          ['Mes cours', data.ownedCourses, BookOpen],
          ['Étudiants évalués', data.distinctStudents, Users],
          ['Quiz terminés', data.completedQuizzes, GraduationCap],
          ['Score moyen', scoreLabel(data.averageScore), Trophy],
        ]}
      />
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="rounded-xl border border-border bg-white p-5">
          <h2 className="font-semibold">Performances par cours</h2>
          {data.byCourse.length ? (
            data.byCourse.map((item) => (
              <ScoreBar key={item.courseId} label={item.courseTitle} score={item.averageScore} />
            ))
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Les moyennes apparaîtront après les premiers quiz.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-border bg-white p-5">
          <h2 className="font-semibold">Actions rapides</h2>
          <div className="mt-4 space-y-3">
            <Link
              to="/enseignant/cours"
              className="flex items-center gap-3 rounded-lg border border-border p-4 text-sm hover:border-indigo-300"
            >
              <BookOpen size={19} className="text-indigo-600" />
              Créer ou gérer un cours
            </Link>
            <Link
              to="/enseignant/resultats"
              className="flex items-center gap-3 rounded-lg border border-border p-4 text-sm hover:border-indigo-300"
            >
              <Award size={19} className="text-indigo-600" />
              Consulter les résultats
            </Link>
          </div>
        </section>
      </div>
      <section className="mt-5 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold">Résultats récents</h2>
        {data.recentResults.length ? (
          <div className="mt-3 divide-y">
            {data.recentResults.map((r) => (
              <Link
                key={r.id}
                to="/enseignant/resultats"
                className="flex justify-between gap-2 py-3 hover:text-indigo-700 text-sm"
              >
                <span>
                  <b>{r.studentName}</b>
                  <br />
                  <span className="text-muted-foreground">{r.courseTitle}</span>
                </span>
                <b className="text-indigo-700">{r.score}/100</b>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-8 text-center text-sm text-muted-foreground">Aucun résultat récent</p>
        )}
      </section>
    </div>
  )
}
