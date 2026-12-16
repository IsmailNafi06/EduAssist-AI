import { useAuth } from '@/context/AuthContext'
import { RefreshCw, type LucideIcon } from 'lucide-react'

const colors = [
  'text-indigo-600 bg-indigo-50',
  'text-blue-600 bg-blue-50',
  'text-violet-600 bg-violet-50',
  'text-teal-700 bg-teal-50',
]
export const scoreLabel = (score: number | null) =>
  score == null ? '—' : score.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' / 100'

export function DashboardHeader({
  cards,
  pending,
  reload,
}: {
  cards: readonly (readonly [string, string | number, LucideIcon])[]
  pending: boolean
  reload: () => void
}) {
  const { user } = useAuth()
  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-indigo-600">Tableau de bord</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Bonjour, {user?.fullName}
          </h1>
        </div>
        <button
          onClick={reload}
          disabled={pending}
          className="flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium hover:bg-indigo-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={pending ? 'animate-spin' : ''} />
          Actualiser
        </button>
      </header>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(([label, value, Icon], i) => (
          <div key={label} className="rounded-xl border border-border bg-white p-4 shadow-sm sm:p-5">
            <dt className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className={'grid size-9 place-items-center rounded-lg ' + colors[i]}>
                <Icon size={19} />
              </span>
              {label}
            </dt>
            <dd className="mt-3 text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

export function ScoreBar({ label, score }: { label: string; score: number | null }) {
  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center justify-between gap-2 text-sm">
        <span>{label}</span>
        <b className="shrink-0 text-indigo-700">{score == null ? 'Non évalué' : scoreLabel(score)}</b>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div style={{ width: (score ?? 0) + '%' }} className="h-full rounded-full bg-indigo-500" />
      </div>
    </div>
  )
}
