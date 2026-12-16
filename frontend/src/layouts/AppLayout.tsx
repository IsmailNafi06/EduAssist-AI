import { Logo } from '@/components/common/Logo'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LogOut,
  Menu,
  MessageSquareText,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const student = user?.role === 'STUDENT'
  const links = student
    ? [
        ['/etudiant/tableau-de-bord', BarChart3, 'Tableau de bord'],
        ['/etudiant/cours', BookOpen, 'Cours'],
        ['/etudiant/assistant', MessageSquareText, 'Assistant IA'],
        ['/etudiant/fiches', FileText, 'Fiches de révision'],
        ['/etudiant/quiz', ClipboardCheck, 'Quiz'],
        ['/etudiant/resultats', GraduationCap, 'Mes résultats'],
      ]
    : [
        ['/enseignant/tableau-de-bord', BarChart3, 'Tableau de bord'],
        ['/enseignant/cours', BookOpen, 'Mes cours'],
        ['/enseignant/resultats', GraduationCap, 'Résultats'],
      ]

  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const disconnect = () => {
    logout()
    navigate('/connexion')
  }
  return (
    <div className="min-h-svh bg-background">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto print:hidden border-r border-border bg-white transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full invisible lg:visible'}`}
      >
        <div className="flex h-[72px] items-center justify-between px-5">
          <NavLink
            to={student ? '/etudiant/tableau-de-bord' : '/enseignant/tableau-de-bord'}
            onClick={() => setOpen(false)}
          >
            <Logo />
          </NavLink>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Fermer">
            <X />
          </button>
        </div>
        <nav aria-label="Menu principal" className="space-y-1.5 px-3 pt-4">
          {links.map(([to, Icon, label]) => (
            <NavLink
              key={to as string}
              to={to as string}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`
              }
            >
              <Icon size={19} />
              {label as string}
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && (
        <button
          aria-label="Fermer la navigation"
          className="fixed inset-0 z-30 bg-black/20 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <main className="lg:pl-64 print:!pl-0">
        <header className="print:hidden sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Ouvrir le menu">
              <Menu />
            </button>
            <div>
              <p className="text-xs text-muted-foreground">
                {student ? 'Espace étudiant' : 'Espace enseignant'}
              </p>
              <p className="font-semibold">{user?.fullName}</p>
            </div>
          </div>
          <button
            aria-label="Déconnexion"
            title="Déconnexion"
            onClick={disconnect}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-slate-50"
          >
            <LogOut size={17} />
            <span className="hidden sm:inline">Déconnexion</span>
          </button>
        </header>
        <div className="mx-auto max-w-[1360px] p-4 sm:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
