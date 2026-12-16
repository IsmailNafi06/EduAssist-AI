import { ArrowUpRight, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

const swaggerUrl = new URL('/swagger-ui/index.html', new URL(api.getUri(), window.location.origin))

export default function App() {
  return (
    <main className="mx-auto flex min-h-svh max-w-5xl flex-col px-6 py-8 sm:px-12">
      <header className="flex items-center gap-3 font-semibold tracking-tight">
        <BookOpen aria-hidden className="text-primary" /> EduAssist AI
      </header>
      <section className="my-auto py-16">
        <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
          Projet de stage · Ismail Nafi
        </p>
        <h1 className="mt-5 text-5xl font-semibold tracking-tight sm:text-7xl">
          EduAssist <span className="text-primary">AI</span>
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
          Plateforme d’assistance pédagogique en cours de développement.
        </p>
        {import.meta.env.DEV && (
          <Button asChild className="mt-8">
            <a href={swaggerUrl.href} target="_blank" rel="noreferrer">
              Explorer l’API <ArrowUpRight aria-hidden size={18} />
            </a>
          </Button>
        )}
      </section>
    </main>
  )
}
