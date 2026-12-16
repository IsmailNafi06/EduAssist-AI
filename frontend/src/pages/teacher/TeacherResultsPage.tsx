import { useResource } from '@/lib/useResource'
import { RefreshCw } from 'lucide-react'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { ResultRow } from '@/types/api'
import { EmptyState, ErrorState, LoadingState } from '@/components/common/PageState'

export default function TeacherResultsPage() {
  const {
    data: results = [],
    error,
    pending: loading,
    reload: load,
  } = useResource<ResultRow[]>('/results/teacher', true)
  const [search, setSearch] = useState('')
  const [course, setCourse] = useState('')
  const [sort, setSort] = useState<'date' | 'score'>('date')
  const courses = useMemo(
    () => [...new Map(results.map((r) => [String(r.courseId), r.courseTitle])).entries()],
    [results],
  )
  const filtered = useMemo(
    () =>
      results
        .filter((r) => !course || String(r.courseId) === course)
        .filter((r) =>
          `${r.studentName} ${r.quizTitle} ${r.courseTitle} ${r.subject}`
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .sort((a, b) => (sort === 'score' ? b.score - a.score : b.completedAt.localeCompare(a.completedAt))),
    [results, course, search, sort],
  )
  if (loading && !results.length) return <LoadingState />
  if (error) return <ErrorState message={error} retry={load} />
  return (
    <div>
      <div className="mb-6 relative pr-12">
        <button
          aria-label="Actualiser les résultats"
          onClick={load}
          disabled={loading}
          className="absolute right-0 top-2 rounded-lg border border-border bg-white p-2.5 hover:bg-indigo-50"
        >
          <RefreshCw size={18} />
        </button>
        <p className="text-sm text-muted-foreground">Suivi pédagogique</p>
        <h1 className="mt-1 text-3xl font-semibold">Résultats des étudiants</h1>
      </div>
      <div className="mb-5 flex flex-col gap-3 xl:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un étudiant ou un cours"
            className="h-11 w-full rounded-lg border border-border bg-white pl-10 pr-3"
          />
        </div>
        <select
          aria-label="Filtrer par cours"
          value={course}
          onChange={(e) => setCourse(e.target.value)}
          className="h-11 max-w-full xl:max-w-[32%] rounded-lg border border-border bg-white px-3"
        >
          <option value="">Tous les cours</option>
          {courses.map(([id, title]) => (
            <option value={id} key={id}>
              {title}
            </option>
          ))}
        </select>
        <select
          aria-label="Trier"
          value={sort}
          onChange={(e) => setSort(e.target.value as 'date' | 'score')}
          className="h-11 max-w-full xl:max-w-[32%] rounded-lg border border-border bg-white px-3"
        >
          <option value="date">Trier par date</option>
          <option value="score">Trier par score</option>
        </select>
      </div>
      {filtered.length ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-slate-50">
              <tr>
                <th className="p-4">Étudiant</th>
                <th>Cours</th>
                <th>Évaluation</th>
                <th>Date</th>
                <th>Réponses</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="p-4 font-medium">{r.studentName}</td>
                  <td>{r.courseTitle}</td>
                  <td>{r.quizTitle}</td>
                  <td>{new Date(r.completedAt).toLocaleDateString('fr-FR')}</td>
                  <td>
                    {r.correctAnswers}/{r.totalQuestions}
                  </td>
                  <td className="font-semibold text-indigo-700">{r.score}/100</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="Aucun résultat"
          description={
            search || course ? 'Modifiez les filtres.' : 'Les évaluations terminées apparaîtront ici.'
          }
        />
      )}
    </div>
  )
}
