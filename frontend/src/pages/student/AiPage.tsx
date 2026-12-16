import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Markdown, copyText } from '@/components/common/Markdown'
import { useResource } from '@/lib/useResource'
import { Copy, Send, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { api, apiErrorMessage } from '@/lib/api'
import type { ChatResponse, Course } from '@/types/api'
import { EmptyState, ErrorState, LoadingState } from '@/components/common/PageState'

type Message = { role: 'USER' | 'ASSISTANT'; content: string }

export default function AiPage() {
  const [params] = useSearchParams()
  const catalogue = useResource<Course[]>('/courses')
  const courses = catalogue.data?.filter((c) => c.hasDocument) ?? []
  const [courseId, setCourseId] = useState(params.get('courseId') || '')
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (messages.length) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, loading])

  const send = async () => {
    if (!courses.some((c) => String(c.id) === courseId) || !question.trim() || loading) return
    setError('')
    const prompt = question.trim()
    setMessages((old) => [...old, { role: 'USER', content: prompt }])
    setQuestion('')
    setLoading(true)
    try {
      const history = messages.slice(-6).map((m) => ({ ...m, content: m.content.slice(0, 1000) }))
      const { data } = await api.post<ChatResponse>('/ai/chat', {
        courseId: Number(courseId),
        question: prompt,
        history,
      })
      setMessages((old) => [...old, { role: 'ASSISTANT', content: data.answer }])
      if (data.additionalKnowledge)
        setMessages((old) => [
          ...old,
          { role: 'ASSISTANT', content: `**Complément hors support :** ${data.additionalKnowledge}` },
        ])
      if (!data.foundInCourse) toast.warning('La réponse n’est pas entièrement étayée par le support.')
      if (data.partialCoverage) toast.warning('La couverture du support est partielle.')
    } catch (caught) {
      setError(apiErrorMessage(caught))
      setMessages((old) => old.slice(0, -1))
      setQuestion(prompt)
    } finally {
      setLoading(false)
    }
  }
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void send()
    }
  }
  if (catalogue.error) return <ErrorState message={catalogue.error} retry={catalogue.reload} />
  if (!catalogue.data) return <LoadingState label="Chargement des cours…" />
  if (!courses.length)
    return (
      <EmptyState
        title="Aucun support disponible"
        description="L’assistant sera accessible dès qu’un enseignant aura publié un PDF."
        to="/etudiant/cours"
        action="Voir les cours"
      />
    )
  return (
    <div>
      <div className="mb-5">
        <p className="text-sm text-muted-foreground">Apprentissage assisté</p>
        <h1 className="mt-1 text-3xl font-semibold">Assistant pédagogique</h1>
      </div>
      {error && (
        <div className="mb-4">
          <ErrorState message={error} />
        </div>
      )}
      <div className="grid min-h-[540px] overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-[255px_minmax(0,1fr)]">
        <aside className="border-b border-border p-4 lg:border-b-0 lg:border-r">
          <label className="text-sm font-medium">
            Cours
            <select
              disabled={loading}
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value)
                setMessages([])
                setError('')
                setQuestion('')
              }}
              className="mt-2 h-11 w-full rounded-lg border border-border bg-white px-3"
            >
              <option value="">Sélectionner</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </label>
        </aside>
        <section className="flex h-[max(475px,calc(100svh-315px))] flex-col lg:h-[max(540px,calc(100svh-235px))]">
          <div className="flex-1 space-y-5 overflow-y-auto p-3 sm:p-5">
            {messages.length === 0 ? (
              <div className="mx-auto mt-6 sm:mt-16 max-w-lg text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Sparkles />
                </span>
                <h2 className="mt-4 text-xl font-semibold">Que souhaitez-vous comprendre ?</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Posez une question sur le cours sélectionné.
                </p>
                <div className="mt-6 grid gap-2">
                  {[
                    'Explique-moi les concepts essentiels',
                    'Donne-moi un exemple simple',
                    'Quels points réviser pour l’examen ?',
                  ].map((item) => (
                    <button
                      key={item}
                      onClick={() => setQuestion(item)}
                      className="rounded-lg border border-border p-3 text-sm hover:border-indigo-300"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === 'USER' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`group relative min-w-0 max-w-[95%] sm:max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'USER' ? 'bg-indigo-600 text-white' : 'border border-border bg-slate-50'}`}
                  >
                    {message.role === 'ASSISTANT' ? <Markdown text={message.content} /> : message.content}
                    {message.role === 'ASSISTANT' && (
                      <button
                        aria-label="Copier"
                        onClick={() => void copyText(message.content)}
                        className="mt-2 ml-auto flex rounded p-1 text-muted-foreground hover:bg-indigo-100"
                      >
                        <Copy size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="size-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
                Génération en cours…
              </div>
            )}
            <div ref={endRef} />
          </div>
          <div className="border-t border-border p-4">
            <div className="flex gap-2">
              <textarea
                aria-label="Question"
                maxLength={1500}
                disabled={loading}
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={keyDown}
                placeholder="Écrire votre question…"
                className="max-h-32 flex-1 resize-none rounded-lg border border-border px-3 py-2 outline-none focus:border-indigo-500"
              />
              <button
                aria-label="Envoyer"
                disabled={!courses.some((c) => String(c.id) === courseId) || !question.trim() || loading}
                onClick={() => void send()}
                className="grid size-11 place-items-center self-end rounded-lg bg-indigo-600 text-white disabled:opacity-40"
              >
                <Send size={19} />
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Entrée pour envoyer · Maj + Entrée pour une nouvelle ligne
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
