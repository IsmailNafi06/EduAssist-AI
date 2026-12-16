import { Logo } from '@/components/common/Logo'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, GraduationCap, Sparkles } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiErrorMessage } from '@/lib/api'
import { Button } from '@/components/ui/button'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(email.trim(), password)
      navigate(user.role === 'TEACHER' ? '/enseignant/tableau-de-bord' : '/etudiant/tableau-de-bord')
    } catch (caught) {
      setError(apiErrorMessage(caught, 'Identifiants incorrects.'))
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (role: 'TEACHER' | 'STUDENT') => {
    if (!import.meta.env.DEV) return
    setError('')
    setEmail(role === 'TEACHER' ? 'teacher@eduassist.ma' : 'student@eduassist.ma')
    setPassword(role === 'TEACHER' ? 'Teacher123!' : 'Student123!')
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-[1.15fr_0.85fr]">
      <section className="hidden bg-[#111827] px-12 py-10 text-white lg:flex lg:flex-col">
        <Logo />
        <div className="my-auto max-w-xl">
          <div className="mb-6 grid size-14 place-items-center rounded-2xl bg-indigo-500/20 text-indigo-300">
            <Sparkles />
          </div>
          <h1 className="text-5xl font-semibold leading-tight">
            Votre parcours d’apprentissage, accompagné par l’IA.
          </h1>
          <p className="mt-5 text-lg text-slate-300">
            Accédez à vos cours, générez des fiches et préparez vos quiz depuis un espace unique.
          </p>
          <div className="mt-10 flex gap-8 text-sm text-slate-300">
            <span className="flex items-center gap-2">
              <GraduationCap size={18} /> Cours structurés
            </span>
            <span>Quiz personnalisés</span>
          </div>
        </div>
      </section>
      <section className="grid place-items-center px-6 py-10">
        <form onSubmit={submit} className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-3xl font-semibold">Connexion</h2>
          <p className="mt-2 text-muted-foreground">Accédez à votre espace EduAssist.</p>
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}
          <label className="mt-7 block text-sm font-medium">
            Adresse email
            <input
              autoComplete="username"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-border bg-white px-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <label className="mt-5 block text-sm font-medium">
            Mot de passe
            <div className="relative mt-2">
              <input
                autoComplete="current-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-lg border border-border bg-white px-3 pr-11 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-muted-foreground"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </label>
          <Button type="submit" disabled={loading} className="mt-6 h-11 w-full">
            {loading ? 'Connexion…' : 'Se connecter'}
          </Button>
          {import.meta.env.DEV && (
            <div className="mt-6 border-t border-border pt-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Accès de démonstration
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => fillDemo('TEACHER')}>
                  Enseignant
                </Button>
                <Button type="button" variant="outline" onClick={() => fillDemo('STUDENT')}>
                  Étudiant
                </Button>
              </div>
            </div>
          )}
        </form>
      </section>
    </main>
  )
}
