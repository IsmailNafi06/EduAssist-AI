import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Search } from 'lucide-react'
import { api, apiErrorMessage } from '@/lib/api'
import type { Course } from '@/types/api'
import { EmptyState, ErrorState, LoadingState } from '@/components/common/PageState'

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [search, setSearch] = useState('')
  const [subject, setSubject] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const load = () => {
    setLoading(true)
    setError('')
    void api
      .get<Course[]>('/courses')
      .then(({ data }) => setCourses(data))
      .catch((caught) => setError(apiErrorMessage(caught)))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])
  const subjects = useMemo(() => [...new Set(courses.map((course) => course.subject))], [courses])
  const filtered = courses.filter(
    (course) =>
      (!subject || course.subject === subject) &&
      `${course.title} ${course.subject} ${course.description} ${course.teacherName}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} retry={load} />
  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">Catalogue</p>
        <h1 className="mt-1 text-3xl font-semibold">Cours disponibles</h1>
      </div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un cours"
            className="h-11 w-full rounded-lg border border-border bg-white pl-10 pr-3 outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="h-11 rounded-lg border border-border bg-white px-3"
        >
          <option value="">Toutes les matières</option>
          {subjects.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>
      {filtered.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((course) => (
            <Link
              key={course.id}
              to={`/etudiant/cours/${course.id}`}
              className="flex flex-col rounded-xl border border-border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300"
            >
              <div className="mb-4 grid size-11 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                <BookOpen size={21} />
              </div>
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                {course.subject}
              </p>
              <h2 className="mt-2 text-lg font-semibold">{course.title}</h2>
              <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted-foreground">{course.description}</p>
              <div className="mt-5 flex justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                <span>{course.teacherName}</span>
                <span className={course.hasDocument ? 'text-green-700' : 'text-orange-700'}>
                  {course.hasDocument ? 'PDF disponible' : 'Sans PDF'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : courses.length ? (
        <div>
          <EmptyState title="Aucun cours trouvé" description="Essayez un autre titre ou une autre matière." />
          <button
            className="mx-auto mt-3 block text-sm font-semibold text-indigo-700"
            onClick={() => {
              setSubject('')
              setSearch('')
            }}
          >
            Effacer les filtres
          </button>
        </div>
      ) : (
        <EmptyState
          title="Aucun cours publié"
          description="Les cours apparaîtront ici dès leur publication."
        />
      )}
    </div>
  )
}
