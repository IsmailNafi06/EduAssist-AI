import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Markdown, copyText } from '@/components/common/Markdown'
import { useResource } from '@/lib/useResource'
import { Copy, Printer, Sparkles } from 'lucide-react'

import { api, apiErrorMessage } from '@/lib/api'
import type { Course, SummaryResponse } from '@/types/api'
import { EmptyState, ErrorState, LoadingState } from '@/components/common/PageState'

export default function SummaryPage() {
  const [params] = useSearchParams()
  const catalogue = useResource<Course[]>('/courses')
  const courses = catalogue.data?.filter((c) => c.hasDocument) ?? []
  const [courseId, setCourseId] = useState(params.get('courseId') || '')
  const [level, setLevel] = useState<'SHORT' | 'STANDARD' | 'DETAILED'>('STANDARD')
  const [summary, setSummary] = useState<SummaryResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const generate = async () => {
    if (!courseId) return
    setLoading(true)
    setSummary(null)
    setError('')
    try {
      const { data } = await api.post<SummaryResponse>('/ai/summary', {
        courseId: Number(courseId),
        detailLevel: level,
      })
      setSummary(data)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }
  if (catalogue.error) return <ErrorState message={catalogue.error} retry={catalogue.reload} />
  if (!catalogue.data) return <LoadingState label="Chargement des cours…" />
  if (!courses.length)
    return (
      <EmptyState
        title="Aucun support disponible"
        description="Un PDF de cours est nécessaire pour générer une fiche."
        to="/etudiant/cours"
        action="Voir les cours"
      />
    )
  return (
    <div>
      <div className="mb-6 print:hidden">
        <p className="text-sm text-muted-foreground">Synthèse pédagogique</p>
        <h1 className="mt-1 text-3xl font-semibold">Fiches de révision</h1>
      </div>
      {error && <ErrorState message={error} />}
      <div className="mt-5 grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)] print:block">
        <aside className="print:hidden h-fit rounded-xl border border-border bg-white p-5">
          <label className="block text-sm font-medium">
            Cours
            <select
              disabled={loading}
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value)
                setSummary(null)
                setError('')
              }}
              className="mt-2 h-11 w-full rounded-lg border border-border px-3"
            >
              <option value="">Sélectionner</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-5 block text-sm font-medium">
            Niveau de détail
            <select
              disabled={loading}
              value={level}
              onChange={(e) => {
                setLevel(e.target.value as typeof level)
                setSummary(null)
                setError('')
              }}
              className="mt-2 h-11 w-full rounded-lg border border-border px-3"
            >
              <option value="SHORT">Court</option>
              <option value="STANDARD">Standard</option>
              <option value="DETAILED">Détaillé</option>
            </select>
          </label>
          <button
            disabled={!courses.some((c) => String(c.id) === courseId) || loading}
            onClick={() => void generate()}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 text-sm font-medium text-white disabled:opacity-40"
          >
            <Sparkles size={18} />
            {loading ? 'Génération…' : 'Générer la fiche'}
          </button>
        </aside>
        <article className="min-h-[600px] rounded-xl border border-border bg-white p-6 sm:p-10">
          <div className="print:hidden mb-5 flex justify-end gap-2">
            {summary && (
              <>
                <button
                  onClick={() => {
                    void copyText(summary.markdown)
                  }}
                  className="flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm"
                >
                  <Copy size={16} />
                  Copier
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm"
                >
                  <Printer size={16} />
                  Imprimer
                </button>
              </>
            )}
          </div>
          {summary ? (
            <>
              <p className="mb-4 rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
                {summary.partialCoverage ? 'Couverture partielle : ' : ''}
                {summary.sectionsUsed}/{summary.totalSections} sections consultées
              </p>
              <h2 className="mb-5 text-2xl font-bold">
                {courses.find((c) => c.id === summary.courseId)?.title}
              </h2>
              <Markdown text={summary.markdown} />
            </>
          ) : (
            <div className="grid min-h-[500px] place-items-center text-center text-sm text-muted-foreground">
              <div>
                <Sparkles className="mx-auto mb-3 text-indigo-300" size={32} />
                {loading
                  ? 'Rédaction de la fiche en cours…'
                  : 'Choisissez un cours et le niveau de détail, puis générez la fiche.'}
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  )
}
