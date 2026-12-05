import { AuthProvider, CREDITS_SOURCE, LEGAL_DOCS, useAuth, type LegalDoc } from '@alovia/shared'
import { Logo, Markdown, SignInForm } from '@alovia/ui'
import { QueryClientProvider } from '@tanstack/react-query'
import {
  createBrowserRouter,
  Link,
  Navigate,
  Outlet,
  RouterProvider,
  useNavigate,
} from 'react-router'

import { AccountGate } from '../components/AccountGate'
import { useMe } from '../components/DoctorShell'
import { HomePage, NewPatientPage, PatientsPage } from '../pages/HomePages'
import { GeneticReviewPage } from '../pages/GeneticReviewPage'
import { AdminPage } from '../pages/AdminPage'
import { PatientPage } from '../pages/PatientPage'
import { RuleReviewPage } from '../pages/RuleReviewPage'
import { SetPasswordPage } from '../pages/SetPasswordPage'
import { authClient, queryClient } from './services'

function PublicLayout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-6">
      <div aria-hidden="true" className="glass-backdrop" />
      <header>
        <Link to="/" className="tap no-underline">
          <Logo />
        </Link>
      </header>
      {/* about 70 characters per line (impeccable detect: line-length) */}
      <main id="main" className="mx-auto flex w-full max-w-[70ch] flex-1 flex-col">
        <Outlet />
      </main>
      <footer className="border-t border-border pt-4 text-sm">
        <nav aria-label="Legal">
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {LEGAL_DOCS.map((doc) => (
              <li key={doc.path}>
                <Link className="tap" to={doc.path}>
                  {doc.title}
                </Link>
              </li>
            ))}
            <li>
              <Link className="tap" to="/about">
                About
              </Link>
            </li>
          </ul>
        </nav>
      </footer>
    </div>
  )
}

function SignInPage() {
  const { client, session, loading } = useAuth()
  const navigate = useNavigate()
  if (!loading && session) return <Navigate to="/home" replace />
  return (
    // a glass box in the middle of the screen (DEC-119)
    <section className="glass-card m-auto flex w-full max-w-md flex-col gap-4 rounded-[28px] p-6 sm:p-8">
      <h1>Doctor sign-in</h1>
      <p className="text-muted">Research prototype. Not for clinical use. Use test data only.</p>
      <SignInForm
        onSubmit={async (email, password) => {
          const { error } = await client.auth.signInWithPassword({ email, password })
          if (error) return 'Email or password is not correct, or the email is not confirmed yet.'
          navigate('/home')
          return null
        }}
      />
      <p>Doctor accounts are invited by the administrator.</p>
    </section>
  )
}

function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article aria-label={doc.title}>
      <Markdown source={doc.source} />
    </article>
  )
}

function AboutPage() {
  return (
    <article className="flex flex-col gap-4">
      <h1>About Alovia</h1>
      <p>A woman-centric pregnancy companion web app with a doctor dashboard.</p>
      <p className="font-semibold">
        Research prototype (academic capstone, MJCET AI &amp; DS). Not for clinical use. Use test
        data only.
      </p>
      {/* TODO(OPEN): team names, supervisor and privacy contact email (owner to provide) */}
      <p>Team, supervisor and contact email: to be added.</p>
      <Markdown source={CREDITS_SOURCE} />
    </article>
  )
}

/** Admin screens are for the admin role only (Dashboard spec §21). */
function AdminOnly() {
  const me = useMe()
  if (me.user.role !== 'admin') return <Navigate to="/home" replace />
  return <AdminPage />
}

function NotFound() {
  return (
    <section className="flex flex-col gap-4">
      <h1>We couldn't find this.</h1>
      <Link to="/">Back to the start page</Link>
    </section>
  )
}

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <Navigate to="/home" replace /> },
      { path: '/signin', element: <SignInPage /> },
      { path: '/set-password', element: <SetPasswordPage /> },
      { path: '/about', element: <AboutPage /> },
      ...LEGAL_DOCS.map((doc) => ({ path: doc.path, element: <LegalPage doc={doc} /> })),
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    element: <AccountGate />,
    children: [
      { path: '/home', element: <HomePage /> },
      { path: '/patients', element: <PatientsPage /> },
      { path: '/patients/new', element: <NewPatientPage /> },
      { path: '/patients/:id/:tab?', element: <PatientPage /> },
      { path: '/genetic-review', element: <GeneticReviewPage /> },
      { path: '/rule-review', element: <RuleReviewPage /> },
      { path: '/admin', element: <AdminOnly /> },
    ],
  },
])

export function App() {
  return (
    <AuthProvider client={authClient}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </AuthProvider>
  )
}
