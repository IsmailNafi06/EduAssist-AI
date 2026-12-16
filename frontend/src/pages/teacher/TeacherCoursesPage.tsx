import { DocumentActions } from '@/components/common/DocumentActions'
import { useEffect, useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { api, apiErrorMessage } from '@/lib/api'
import type { Course } from '@/types/api'
import { EmptyState, ErrorState, LoadingState } from '@/components/common/PageState'

const blank = { title: '', subject: '', description: '' }
export default function TeacherCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(blank)
  const [editing, setEditing] = useState<number | null>(null)
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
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
  const openCreate = () => {
    setEditing(null)
    setForm(blank)
    setShow(true)
  }
  const openEdit = (course: Course) => {
    setEditing(course.id)
    setForm({ title: course.title, subject: course.subject, description: course.description })
    setShow(true)
  }
  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      if (editing) {
        await api.put(`/courses/${editing}`, form)
      } else {
        await api.post('/courses', form)
      }
      setShow(false)
      toast.success(editing ? 'Cours modifié' : 'Cours créé')
      load()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setSaving(false)
    }
  }
  const remove = async (course: Course) => {
    if (!window.confirm(`Supprimer « ${course.title} » ?`)) return
    try {
      await api.delete(`/courses/${course.id}`)
      toast.success('Cours supprimé')
      load()
    } catch (caught) {
      toast.error(apiErrorMessage(caught, 'Impossible de supprimer le cours.'))
    }
  }
  const upload = async (courseId: number, file: File) => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Sélectionnez un fichier PDF.')
      return
    }
    if (file.size > 10485760) {
      toast.error('Le PDF dépasse 10 Mio.')
      return
    }
    setUploading(courseId)
    const multipart = new FormData()
    multipart.append('file', file)
    try {
      const { data } = await api.post<{ extractedCharacters: number }>(
        `/courses/${courseId}/document`,
        multipart,
      )
      toast.success(`PDF importé · ${data.extractedCharacters} caractères extraits`)
      load()
    } catch (caught) {
      toast.error(apiErrorMessage(caught))
    } finally {
      setUploading(null)
    }
  }
  const filtered = courses.filter((course) =>
    `${course.title} ${course.subject}`.toLowerCase().includes(search.toLowerCase()),
  )
  if (loading) return <LoadingState />
  if (error && !show) return <ErrorState message={error} retry={load} />
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Bibliothèque pédagogique</p>
          <h1 className="mt-1 text-3xl font-semibold">Mes cours</h1>
        </div>
        <button
          onClick={openCreate}
          className="flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white"
        >
          <Plus size={18} />
          Nouveau cours
        </button>
      </div>
      {show && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
          <form
            aria-label={editing ? 'Modifier le cours' : 'Créer un cours'}
            role="dialog"
            aria-modal="true"
            onKeyDown={(e) => {
              if (e.key === 'Escape' && !saving) {
                setError('')
                setShow(false)
              }
            }}
            onSubmit={save}
            className="max-h-[90svh] overflow-auto w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-xl font-semibold">{editing ? 'Modifier le cours' : 'Créer un cours'}</h2>
            {error && (
              <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="mt-5 block text-sm font-medium">
              Titre
              <input
                required
                maxLength={180}
                autoFocus
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-2 h-11 w-full rounded-lg border border-border px-3"
              />
            </label>
            <label className="mt-4 block text-sm font-medium">
              Matière
              <input
                required
                maxLength={100}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="mt-2 h-11 w-full rounded-lg border border-border px-3"
              />
            </label>
            <label className="mt-4 block text-sm font-medium">
              Description
              <textarea
                required
                maxLength={5000}
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-2 w-full rounded-lg border border-border px-3 py-2"
              />
            </label>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setError('')
                  setShow(false)
                }}
                className="h-10 rounded-lg border border-border px-4"
              >
                Annuler
              </button>
              <button
                disabled={saving || !form.title.trim() || !form.description.trim() || !form.subject.trim()}
                className="h-10 rounded-lg bg-indigo-600 px-4 text-white"
              >
                {editing ? 'Enregistrer' : 'Créer'}
              </button>
            </div>
          </form>
        </div>
      )}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Rechercher un cours"
        className="mb-5 h-11 w-full max-w-md rounded-lg border border-border bg-white px-3"
      />
      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((course) => (
            <article
              key={course.id}
              className="flex min-w-0 flex-col rounded-xl border border-border bg-white p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-indigo-600">{course.subject}</p>
                  <h2 className="mt-2 font-semibold">{course.title}</h2>
                </div>
                <div className="flex gap-1">
                  <button
                    aria-label="Modifier"
                    onClick={() => openEdit(course)}
                    className="grid size-9 place-items-center rounded-lg hover:bg-slate-100"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    aria-label="Supprimer"
                    onClick={() => void remove(course)}
                    className="grid size-9 place-items-center rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
              <p className="mt-3 flex-1 whitespace-pre-wrap text-sm text-muted-foreground">
                {course.description}
              </p>
              <div className="mt-5 border-t border-border pt-4">
                <input
                  id={`pdf-${course.id}`}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void upload(course.id, file)
                    e.target.value = ''
                  }}
                />
                <div className="flex gap-2">
                  <button
                    disabled={uploading !== null}
                    onClick={() => document.getElementById(`pdf-${course.id}`)?.click()}
                    className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-border text-sm"
                  >
                    <Upload size={16} />
                    {uploading === course.id
                      ? 'Import…'
                      : course.hasDocument
                        ? 'Remplacer PDF'
                        : 'Importer PDF'}
                  </button>
                  {course.hasDocument && <DocumentActions key={course.updatedAt} course={course} compact />}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title={search ? 'Aucun cours trouvé' : 'Aucun cours'}
          description={search ? 'Modifiez votre recherche.' : 'Utilisez Nouveau cours pour commencer.'}
        />
      )}
    </div>
  )
}
