import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

export default function PdfReader({ file, title, close }: { file: Blob; title: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [pdf, setPdf] = useState<PDFDocumentProxy>()
  const [number, setNumber] = useState(1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    let alive = true
    let task: ReturnType<typeof getDocument> | undefined
    file
      .arrayBuffer()
      .then(async (data) => {
        if (!alive) return
        task = getDocument({ data, enableXfa: false, useSystemFonts: true, maxImageSize: 16000000 })
        const loaded = await task.promise
        if (alive) setPdf(loaded)
      })
      .catch(() => {
        if (alive) setError('Aperçu indisponible. Téléchargez le support pour le consulter.')
      })
    return () => {
      alive = false
      node.close()
      void task?.destroy()
    }
  }, [file])

  useEffect(() => {
    if (!pdf) return
    let alive = true
    let cancel: (() => void) | undefined
    setBusy(true)
    setError('')
    pdf
      .getPage(number)
      .then(async (page) => {
        if (!alive || !canvas.current) return
        const surface = canvas.current
        const unit = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: Math.min(1500 / unit.width, 2200 / unit.height) })
        surface.width = Math.floor(viewport.width)
        surface.height = Math.floor(viewport.height)
        const task = page.render({ canvas: surface, viewport })
        cancel = () => task.cancel()
        await task.promise
        if (alive) setBusy(false)
      })
      .catch(() => {
        if (alive) setError('Impossible de lire cette page.')
      })
    return () => {
      alive = false
      cancel?.()
    }
  }, [pdf, number])

  return (
    <dialog
      aria-label="Aperçu du PDF"
      ref={dialog}
      onCancel={close}
      className="fixed inset-0 m-auto w-[min(94vw,850px)] max-w-none overflow-hidden rounded-xl bg-slate-100 shadow-xl backdrop:bg-slate-950/55"
    >
      <div className="flex items-center gap-2 border-b border-border bg-white p-3">
        <h2 className="min-w-0 flex-1 truncate font-semibold">{title}</h2>
        <button
          aria-label="Page précédente"
          className="p-2"
          disabled={number === 1}
          onClick={() => setNumber((n) => n - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <span className="whitespace-nowrap text-sm">
          {number} / {pdf?.numPages ?? '…'}
        </span>
        <button
          aria-label="Page suivante"
          className="p-2"
          disabled={!pdf || number === pdf.numPages}
          onClick={() => setNumber((n) => n + 1)}
        >
          <ChevronRight size={18} />
        </button>
        <button aria-label="Fermer le PDF" className="p-2" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <div key={number} className="max-h-[76svh] overflow-auto p-1 sm:p-4">
        {error ? <p role="alert">{error}</p> : busy && <p role="status">Lecture du PDF…</p>}
        <canvas ref={canvas} aria-label={`Page ${number}`} className="mx-auto w-full bg-white shadow-sm" />
      </div>
    </dialog>
  )
}
