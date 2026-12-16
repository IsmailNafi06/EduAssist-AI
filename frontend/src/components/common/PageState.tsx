import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
export function LoadingState({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div role="status" className="space-y-5 motion-safe:animate-pulse">
      <span className="sr-only">{label}</span>
      <div className="h-8 w-52 rounded-lg bg-slate-200" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-28 rounded-xl border border-border bg-white" />
        ))}
      </div>
      <div className="h-60 rounded-xl border border-border bg-white" />
    </div>
  )
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
      <p>{message}</p>
      {retry && (
        <button onClick={retry} className="mt-3 font-semibold underline">
          Réessayer
        </button>
      )}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  to,
  action,
}: {
  title: string
  description: string
  to?: string
  action?: string
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-white px-6 py-12 text-center">
      <BookOpen className="mx-auto mb-3 text-indigo-500" />
      <p className="font-semibold">{title}</p>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      {to && (
        <Link className="mt-4 inline-block text-sm font-semibold text-indigo-700 hover:underline" to={to}>
          {action}
        </Link>
      )}
    </div>
  )
}
