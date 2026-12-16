import { useResource } from '@/lib/useResource'
import { DashboardHeader, ScoreBar, scoreLabel } from '@/components/common/Dashboard'
import { Link } from 'react-router-dom'
import { BookOpen, ClipboardCheck, MessageSquareText, Sparkles, Trophy, Award } from 'lucide-react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'

import type { StudentDashboard } from '@/types/api'
import { ErrorState, LoadingState } from '@/components/common/PageState'

export default function StudentDashboardPage() {
  const { data, pending, error, reload } = useResource<StudentDashboard>('/dashboard/student', true)
  if (error) return <ErrorState message={error} retry={reload} />
  if (!data) return <LoadingState />
  return (
    <div>
      <DashboardHeader
        pending={pending}
        reload={reload}
        cards={[
          ['Cours disponibles', data.availableCourses, BookOpen],
          ['Quiz terminés', data.completedQuizzes, ClipboardCheck],
          ['Score moyen', scoreLabel(data.averageScore), Trophy],
          ['Meilleur score', scoreLabel(data.bestScore), Award],
        ]}
      />
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="min-w-0 rounded-xl border border-border bg-white p-5">
          <h2 className="mb-5 font-semibold">Évolution des scores</h2>
          {data.scoreHistory.length ? (
            <ResponsiveContainer
              width="100%"
              height={200}
              minWidth={0}
              initialDimension={{ width: 330, height: 200 }}
            >
              <LineChart data={data.scoreHistory} margin={{ left: 0, top: 8, right: 18 }}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="4 4" />
                <XAxis
                  dataKey="completedAt"
                  tickFormatter={(date) =>
                    new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
                  }
                  tickMargin={8}
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  width={32}
                  domain={[0, 100]}
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip labelFormatter={(date) => new Date(String(date)).toLocaleString('fr-FR')} />
                <Line
                  name="Score"
                  type="monotone"
                  dataKey="score"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Link className="text-sm text-indigo-700" to="/etudiant/quiz">
              Passez un premier quiz pour suivre votre progression →
            </Link>
          )}
        </section>
        <section className="rounded-xl border border-border bg-white p-5">
          <h2 className="font-semibold">Performances par matière</h2>
          {data.bySubject.length ? (
            data.bySubject.map((item) => (
              <ScoreBar key={item.subject} label={item.subject} score={item.averageScore} />
            ))
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Les moyennes apparaîtront après les premiers quiz.
            </p>
          )}
          {data.subjectsToReview.length > 0 && (
            <p className="mt-4 text-sm text-amber-800">À réviser · {data.subjectsToReview.join(', ')}</p>
          )}
        </section>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-white p-5">
          <h2 className="font-semibold">Accès rapides</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Link
              to="/etudiant/cours"
              className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-indigo-300"
            >
              <BookOpen className="text-indigo-600" size={19} />
              Consulter les cours
            </Link>
            <Link
              to="/etudiant/assistant"
              className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-indigo-300"
            >
              <MessageSquareText className="text-indigo-600" size={19} />
              Poser une question
            </Link>
            <Link
              to="/etudiant/fiches"
              className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-indigo-300"
            >
              <Sparkles className="text-indigo-600" size={19} />
              Générer une fiche
            </Link>
            <Link
              to="/etudiant/quiz"
              className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-indigo-300"
            >
              <ClipboardCheck className="text-indigo-600" size={19} />
              Générer un quiz
            </Link>
          </div>
        </section>
        <section className="rounded-xl border border-border bg-white p-5">
          <h2 className="font-semibold">Résultats récents</h2>
          {data.recentResults.length ? (
            <div className="mt-3 divide-y">
              {data.recentResults.map((r) => (
                <Link
                  key={r.id}
                  to={`/etudiant/quiz?result=${r.quizId}`}
                  className="flex justify-between gap-2 py-3 hover:text-indigo-700 text-sm"
                >
                  <span>
                    <b>{r.quizTitle}</b>
                    <br />
                    <span className="text-muted-foreground">{r.subject}</span>
                  </span>
                  <span className="font-semibold text-indigo-700">{r.score}/100</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-8 text-center text-sm text-muted-foreground">Aucun résultat récent</p>
          )}
        </section>
      </div>
    </div>
  )
}
