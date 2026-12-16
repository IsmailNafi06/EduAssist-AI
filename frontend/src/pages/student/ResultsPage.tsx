import { useResource } from '@/lib/useResource'
import { RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { ResultRow } from '@/types/api'
import { EmptyState, ErrorState, LoadingState } from '@/components/common/PageState'

export default function ResultsPage() {
  const {
    data: results = [],
    error,
    pending: loading,
    reload: load,
  } = useResource<ResultRow[]>('/results/me', true)
  const [search, setSearch] = useState('')
  const filtered = useMemo(
    () =>
      results
        .filter((r) =>
          `${r.quizTitle} ${r.courseTitle} ${r.subject}`.toLowerCase().includes(search.toLowerCase()),
        )
        .sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [results, search],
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
        <p className="text-sm text-muted-foreground">Historique</p>
        <h1 className="mt-1 text-3xl font-semibold">Mes résultats</h1>
      </div>
      <div className="relative mb-5 max-w-md">
        <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un quiz ou une matière"
          className="h-11 w-full rounded-lg border border-border bg-white pl-10 pr-3"
        />
      </div>
      {filtered.length ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-slate-50">
              <tr>
                <th className="p-4">Évaluation</th>
                <th>Cours</th>
                <th>Date</th>
                <th>Réponses</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="p-4 font-medium">
                    <Link
                      className="text-indigo-700 hover:underline"
                      to={`/etudiant/quiz?result=${r.quizId}`}
                    >
                      {r.quizTitle}
                    </Link>
                  </td>
                  <td>{r.courseTitle}</td>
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
            search ? 'Modifiez la recherche.' : 'Terminez un quiz pour consulter vos résultats ici.'
          }
          to="/etudiant/quiz"
          action="Aller aux quiz"
        />
      )}
    </div>
  )
}
