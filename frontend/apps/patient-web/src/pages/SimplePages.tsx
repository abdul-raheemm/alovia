import { CREDITS_SOURCE, useAuth, type LegalDoc } from '@alovia/shared'
import { Button, Card, Markdown, SignInForm, ThemeSwitch } from '@alovia/ui'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'

import { useJourneyHome } from '../app/useJourneyHome'
import { END_TITLE } from './PregnancyEndPage'

export function SignInPage() {
  const { client, session, loading } = useAuth()
  const navigate = useNavigate()
  if (!loading && session) return <Navigate to="/home" replace />
  return (
    <section className="flex max-w-md flex-col gap-4">
      <h1>Sign in</h1>
      <SignInForm
        onSubmit={async (email, password) => {
          const { error } = await client.auth.signInWithPassword({ email, password })
          if (error) return 'Email or password is not correct, or the email is not confirmed yet.'
          navigate('/home')
          return null
        }}
      />
      <p>New here? Ask your doctor for an invite link.</p>
    </section>
  )
}

export function CheckEmailPage() {
  return (
    <section className="flex flex-col gap-4">
      <h1>Check your email</h1>
      <Card>
        <p>
          We sent you a confirmation link. Open it on this device to finish setting up your account.
        </p>
      </Card>
    </section>
  )
}

export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article aria-label={doc.title}>
      <Markdown source={doc.source} />
    </article>
  )
}

/** About page (COMPLIANCE_CHECKLIST item 16) and credits (CREDITS.md). */
export function AboutPage() {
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

/** More: theme switch, legal pages, sign out. Settings (UX_FLOWS P12) grow here in later phases. */
/** One tappable row in a More list: whole row is the target, chevron says it opens a page. */
function MoreRow({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="flex min-h-14 items-center justify-between gap-3 py-2 text-text no-underline"
      >
        {children}
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
      </Link>
    </li>
  )
}

/** A More section: heading outside its card, like every Home section (polish). */
function MoreSection({ title, children }: { title: string; children: ReactNode }) {
  const id = `more-${title.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id}>{title}</h2>
      <Card className="py-2">
        <ul className="flex flex-col divide-y divide-border">{children}</ul>
      </Card>
    </section>
  )
}

export function MorePage() {
  const { client } = useAuth()
  const home = useJourneyHome()
  return (
    <section className="flex flex-col gap-8">
      <h1>More</h1>
      <Card>
        <ThemeSwitch />
      </Card>
      <MoreSection title="My pregnancy">
        <MoreRow to="/dates">Pregnancy dates</MoreRow>
        {/* DEC-112: Doctor notes moved here from the bottom bar */}
        <MoreRow to="/doctor-notes">Doctor notes</MoreRow>
        {/* §11.1 entry, only while the pregnancy is active */}
        {home.data && home.data.state !== 'ended' && (
          <MoreRow to="/pregnancy-end">{END_TITLE}</MoreRow>
        )}
      </MoreSection>
      {/* Journey §4.1: More holds Genetic risk (Module 3) */}
      <MoreSection title="Checks">
        <MoreRow to="/genetic">Genetic risk</MoreRow>
        {/* UX_FLOWS P10: results her doctor shared (Dashboard §10) */}
        <MoreRow to="/results">My results</MoreRow>
      </MoreSection>
      <MoreSection title="Legal">
        <MoreRow to="/privacy">Privacy Policy</MoreRow>
        <MoreRow to="/terms">Terms of Use</MoreRow>
        <MoreRow to="/disclaimer">Medical Disclaimer</MoreRow>
        <MoreRow to="/about">About</MoreRow>
      </MoreSection>
      <Button variant="secondary" className="self-start" onClick={() => void client.auth.signOut()}>
        Sign out
      </Button>
    </section>
  )
}

export function NotFoundPage() {
  return (
    <section className="flex flex-col gap-4">
      <h1>We couldn't find this.</h1>
      <Link to="/">Back to the start page</Link>
    </section>
  )
}
