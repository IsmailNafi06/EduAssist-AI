import { lazy, Suspense, useState } from 'react'
import { Download, Eye } from 'lucide-react'
import { toast } from 'sonner'
import { api, apiErrorMessage } from '@/lib/api'
import type { Course } from '@/types/api'

const PdfReader = lazy(() => import('./PdfReader'))

export function DocumentActions({ course, compact = false }: { course: Course; compact?: boolean }) {
  const [file, setFile] = useState<Blob>()
  const [busy, setBusy] = useState(false)

  async function load(preview: boolean) {
    setBusy(true)
    try {
      const { data } = await api.get<Blob>(`/courses/${course.id}/document`, { responseType: 'blob' })
      if (preview) {
        setFile(data)
      } else {
        const url = URL.createObjectURL(data)
        const link = document.createElement('a')
        link.href = url
        link.download = `cours-${course.id}.pdf`
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch (caught) {
      toast.error(apiErrorMessage(caught, 'Impossible de récupérer le PDF.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {([true, false] as const).map((preview) => {
        const label = preview ? 'Consulter le PDF' : 'Télécharger le PDF'
        const Icon = preview ? Eye : Download
        return (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            disabled={busy}
            onClick={() => void load(preview)}
            className={`flex shrink-0 items-center justify-center gap-2 rounded-lg border border-border text-sm font-medium hover:bg-indigo-50 disabled:opacity-50 ${compact ? 'size-10' : 'mt-3 h-11 w-full'}`}
          >
            <Icon size={18} />
            {!compact && label}
          </button>
        )
      })}
      {file && (
        <Suspense fallback={<span role="status">Ouverture…</span>}>
          <PdfReader file={file} title={course.title} close={() => setFile(undefined)} />
        </Suspense>
      )}
    </>
  )
}
