import ReactMarkdown from 'react-markdown'
import { toast } from 'sonner'

export function Markdown({ text }: { text: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown skipHtml disallowedElements={['img', 'a']} unwrapDisallowed>
        {text}
      </ReactMarkdown>
    </div>
  )
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Texte copié')
  } catch {
    toast.error('Copie indisponible. Sélectionnez le texte pour le copier.')
  }
}
