import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useResource } from '@/lib/useResource'
import { ClipboardCheck, RotateCcw } from 'lucide-react'
import { api, apiErrorMessage } from '@/lib/api'
import type { Course, QuizItem, QuizResult, QuizView } from '@/types/api'
import { EmptyState, ErrorState, LoadingState } from '@/components/common/PageState'

export default function QuizPage() {
  const [params] = useSearchParams()
  const catalogue = useResource<Course[]>('/courses')
  const courses = catalogue.data?.filter((c) => c.hasDocument) ?? []
  const history = useResource<QuizItem[]>('/quizzes')
  const items = history.data ?? []
  const [courseId, setCourseId] = useState(params.get('courseId') || '')
  const [count, setCount] = useState(5)
  const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM')
  const [quiz, setQuiz] = useState<QuizView | null>(null)
  const [result, setResult] = useState<QuizResult | null>(null)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadHistory = history.reload
  const requestedId = Number(params.get('result'))
  useEffect(() => {
    if (requestedId > 0) void openResult(requestedId)
  }, [requestedId])

  const generate = async () => {
    if (!courseId || loading || !Number.isInteger(count)) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const { data } = await api.post<QuizView>('/quizzes/generate', {
        courseId: Number(courseId),
        questionCount: count,
        difficulty,
      })
      setQuiz(data)
      setAnswers({})
      setIndex(0)
      loadHistory()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }
  const openQuiz = async (id: number) => {
    setError('')
    setResult(null)
    try {
      const { data } = await api.get<QuizView>(`/quizzes/${id}`)
      if (data.completed) {
        await openResult(id)
        return
      }
      setQuiz(data)
      setAnswers({})
      setIndex(0)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    }
  }
  const openResult = async (id: number) => {
    setError('')
    try {
      const { data } = await api.get<QuizResult>(`/quizzes/${id}/result`)
      setQuiz(null)
      setResult(data)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    }
  }
  const submit = async () => {
    if (!quiz || loading) return
    const missing = quiz.questions.findIndex((q) => answers[q.id] == null)
    if (missing >= 0) {
      setIndex(missing)
      setError('Répondez à toutes les questions avant la soumission.')
      return
    }
    if (!window.confirm('Voulez-vous terminer et soumettre ce quiz ?')) return
    setLoading(true)
    setError('')
    try {
      const payload = {
        answers: quiz.questions
          .map((q) => ({ questionId: q.id, selectedAnswerIndex: answers[q.id] }))
          .filter((a) => typeof a.selectedAnswerIndex === 'number'),
      }
      if (payload.answers.length !== quiz.questions.length) {
        setError('Répondez à toutes les questions avant la soumission.')
        return
      }
      const { data } = await api.post<QuizResult>(`/quizzes/${quiz.id}/submit`, payload)
      setQuiz(null)
      setResult(data)
      loadHistory()
    } catch (caught) {
      setError(apiErrorMessage(caught))
      loadHistory()
    } finally {
      setLoading(false)
    }
  }

  if (catalogue.error) return <ErrorState message={catalogue.error} retry={catalogue.reload} />
  if (history.error) return <ErrorState message={history.error} retry={history.reload} />
  if (!catalogue.data || !history.data) return <LoadingState label="Chargement des quiz…" />
  if (!courses.length && !items.length)
    return (
      <EmptyState
        title="Aucun quiz disponible"
        description="Un enseignant doit ajouter un support PDF avant votre première évaluation."
        to="/etudiant/cours"
        action="Voir les cours"
      />
    )
  if (result)
    return (
      <div>
        <button
          onClick={() => {
            setResult(null)
            setError('')
          }}
          className="mb-5 text-sm text-indigo-700"
        >
          ← Revenir aux quiz
        </button>
        <div className="rounded-xl border border-border bg-white p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row">
            <div>
              <p className="text-sm text-muted-foreground">Résultat officiel</p>
              <h1 className="mt-1 text-3xl font-semibold">Score : {result.score}/100</h1>
            </div>
            <div className="rounded-lg bg-indigo-50 px-5 py-3 text-center">
              <p className="text-2xl font-semibold text-indigo-700">
                {result.correctAnswers}/{result.totalQuestions}
              </p>
              <p className="text-xs text-muted-foreground">bonnes réponses</p>
            </div>
          </div>
          <div className="mt-6 space-y-4">
            {result.corrections.map((correction, i) => (
              <div
                key={correction.questionId}
                className={`rounded-lg border p-4 ${correction.correct ? 'border-green-200 bg-green-50/40' : 'border-red-200 bg-red-50/40'}`}
              >
                <p className="font-medium">
                  {i + 1}. {correction.statement}
                </p>
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <p>
                    Votre réponse : <b>{correction.options[correction.selectedAnswerIndex]}</b>
                  </p>
                  <p>
                    Bonne réponse : <b>{correction.options[correction.correctAnswerIndex]}</b>
                  </p>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{correction.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )

  if (quiz) {
    const question = quiz.questions[index]
    return (
      <div>
        <button
          disabled={loading}
          className="mb-4 text-sm font-medium text-indigo-700"
          onClick={() => {
            setQuiz(null)
            setError('')
          }}
        >
          ← Revenir aux quiz
        </button>
        {error && <ErrorState message={error} />}{' '}
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Quiz en cours</p>
            <h1 className="mt-1 text-2xl font-semibold">{quiz.title}</h1>
          </div>
          <p className="text-sm font-medium">
            {index + 1}/{quiz.questions.length}
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-indigo-600 transition-all"
            style={{ width: `${((index + 1) / quiz.questions.length) * 100}%` }}
          />
        </div>
        <div className="mt-5 rounded-xl border border-border bg-white p-6">
          <h2 className="text-xl font-semibold">{question.statement}</h2>
          <div className="mt-5 space-y-3">
            {question.options.map((option, i) => (
              <button
                key={i}
                aria-pressed={answers[question.id] === i}
                disabled={loading}
                onClick={() => {
                  setError('')
                  setAnswers((old) => ({ ...old, [question.id]: i }))
                }}
                className={`flex w-full items-center gap-3 rounded-lg border p-4 text-left ${answers[question.id] === i ? 'border-indigo-500 bg-indigo-50' : 'border-border hover:border-indigo-300'}`}
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-xs ${answers[question.id] === i ? 'bg-indigo-600 text-white' : 'bg-slate-100'}`}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                {option}
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
            <button
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
              className="rounded-lg border border-border px-4 py-2 disabled:opacity-40"
            >
              Précédent
            </button>
            <div className="order-last hidden w-full flex-wrap justify-center gap-1 sm:flex">
              {quiz.questions.map((q, i) => (
                <button
                  key={q.id}
                  onClick={() => setIndex(i)}
                  aria-label={`Question ${i + 1}`}
                  className={`size-8 rounded ${answers[q.id] != null ? 'bg-indigo-600 text-white' : 'border border-border'}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            {index < quiz.questions.length - 1 ? (
              <button
                onClick={() => setIndex(index + 1)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-white"
              >
                Suivant
              </button>
            ) : (
              <button
                disabled={loading}
                onClick={() => void submit()}
                className="rounded-lg bg-green-600 px-4 py-2 text-white disabled:opacity-40"
              >
                {loading ? 'Soumission…' : 'Terminer le quiz'}
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">Évaluations</p>
        <h1 className="mt-1 text-3xl font-semibold">Quiz</h1>
      </div>
      {error && (
        <div className="mb-4">
          <ErrorState message={error} />
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="h-fit rounded-xl border border-border bg-white p-5">
          <h2 className="font-semibold">Générer un quiz</h2>
          <label className="mt-4 block text-sm font-medium">
            Cours
            <select
              disabled={loading}
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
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
          <label className="mt-4 block text-sm font-medium">
            Nombre de questions
            <input
              disabled={loading}
              type="number"
              min={5}
              max={15}
              value={count || ''}
              onChange={(e) => setCount(Number(e.target.value))}
              className="mt-2 h-11 w-full rounded-lg border border-border px-3"
            />
          </label>
          <label className="mt-4 block text-sm font-medium">
            Difficulté
            <select
              disabled={loading}
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              className="mt-2 h-11 w-full rounded-lg border border-border px-3"
            >
              <option value="EASY">Facile</option>
              <option value="MEDIUM">Moyenne</option>
              <option value="HARD">Difficile</option>
            </select>
          </label>
          <button
            disabled={
              !courses.some((c) => String(c.id) === courseId) ||
              loading ||
              !Number.isInteger(count) ||
              count < 5 ||
              count > 15
            }
            onClick={() => void generate()}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 text-sm font-medium text-white disabled:opacity-40"
          >
            <ClipboardCheck size={18} />
            {loading ? 'Génération…' : 'Générer'}
          </button>
        </aside>
        <section>
          <h2 className="mb-3 font-semibold">Historique</h2>
          {items.length ? (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white p-4"
                >
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.questionCount} questions · {new Date(item.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  {item.completed ? (
                    <button
                      disabled={loading}
                      onClick={() => void openResult(item.id)}
                      className="rounded-lg border border-border px-3 py-2 text-sm"
                    >
                      Voir le résultat
                    </button>
                  ) : (
                    <button
                      disabled={loading}
                      onClick={() => void openQuiz(item.id)}
                      className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm text-white"
                    >
                      <RotateCcw size={15} />
                      Reprendre
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Aucun quiz" description="Générez votre premier quiz à partir d’un cours." />
          )}
        </section>
      </div>
    </div>
  )
}
