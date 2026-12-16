import { DocumentActions } from '@/components/common/DocumentActions'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MessageSquareText, Sparkles, ClipboardCheck } from 'lucide-react'
import { api, apiErrorMessage } from '@/lib/api'
import type { Course } from '@/types/api'
import { ErrorState, LoadingState } from '@/components/common/PageState'

export default function CourseDetailPage() {
  const { id } = useParams()
  const [course, setCourse] = useState<Course | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    setError('')
    void api
      .get<Course>(`/courses/${id}`)
      .then(({ data }) => setCourse(data))
      .catch((caught) => setError(apiErrorMessage(caught)))
  }, [id])
  if (error) return <ErrorState message={error} />
  if (!course) return <LoadingState />
  return (
    <div>
      <Link to="/etudiant/cours" className="text-sm text-indigo-700">
        ← Tous les cours
      </Link>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-xl border border-border bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.subject}</p>
          <h1 className="mt-2 text-3xl font-semibold">{course.title}</h1>
          <p className="mt-5 leading-7 text-muted-foreground">{course.description}</p>
          <div className="mt-6 border-t border-border pt-5 text-sm">
            <span className="text-muted-foreground">Enseignant :</span> {course.teacherName}
          </div>
        </section>
        <aside className="rounded-xl border border-border bg-white p-5">
          <h2 className="font-semibold">Support pédagogique</h2>
          {course.hasDocument ? (
            <DocumentActions course={course} />
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">Aucun PDF disponible.</p>
          )}
          {course.hasDocument && (
            <div className="mt-5 space-y-2">
              <Link
                to={`/etudiant/assistant?courseId=${course.id}`}
                className="flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white"
              >
                <MessageSquareText size={18} />
                Poser une question
              </Link>
              <Link
                to={`/etudiant/fiches?courseId=${course.id}`}
                className="flex h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm"
              >
                <Sparkles size={18} />
                Générer une fiche
              </Link>
              <Link
                to={`/etudiant/quiz?courseId=${course.id}`}
                className="flex h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm"
              >
                <ClipboardCheck size={18} />
                Générer un quiz
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
