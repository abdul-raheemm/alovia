import type { DoctorAssessment, PatientDetail } from '@alovia/shared'
import { Button } from '@alovia/ui'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, ArrowUpRight, UserPlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'

import { api } from '../app/services'
import { useOpenInbox } from '../components/DoctorShell'
import { Inbox, useInbox } from '../components/Inbox'
import { PatientForm } from '../components/PatientForm'
import { PatientList, usePatients } from '../components/PatientList'

function NewPatientLink() {
  return (
    <Button asChild>
      <Link to="/patients/new">
        <UserPlus aria-hidden="true" className="size-5" />
        New patient
      </Link>
    </Button>
  )
}

/** One summary number (FRONTEND_REDESIGN §8.2): big tabular numeral, small label, no chart. */
function Tile({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="glass-card flex min-h-24 flex-col justify-between gap-2 rounded-[16px] p-3.5">
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd className="text-3xl font-semibold tracking-tight tabular-nums">{value ?? '—'}</dd>
    </div>
  )
}

/** Doctor home as a dashboard (Dashboard §5, UX_FLOWS D2, DEC-116, DEC-119): on tablets and
 * laptops it is split into panels, as in the reference layout — the unseen count with shortcuts,
 * the summary tiles, the needs-attention list and a patient list preview; the page scrolls. Every number comes from data the app already loads (the
 * patient list, the inbox and the genetic review queue); no new API. Phones stack the panels. */
export function HomePage() {
  const patients = usePatients()
  const unseen = useInbox()
  const openInbox = useOpenInbox()
  const queue = useQuery({
    queryKey: ['genetic-queue'],
    queryFn: () => api.get<DoctorAssessment[]>('/doctor/genetic/review-queue'),
  })
  const rows = patients.data
  return (
    <section className="flex flex-col gap-4">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1>Home</h1>
        <NewPatientLink />
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <section
          aria-labelledby="unseen-heading"
          className="glass-card flex flex-col justify-between gap-4 rounded-[20px] p-4"
        >
          <div className="flex flex-col gap-1">
            <h2 id="unseen-heading" className="text-lg">
              Unseen alerts
            </h2>
            <p className="text-5xl font-semibold tracking-tight tabular-nums">
              {unseen.data?.length ?? '—'}
            </p>
          </div>
          {/* buttons stack when the hero is narrow instead of wrapping their words */}
          <div className="flex flex-wrap gap-2 *:flex-1 *:whitespace-nowrap">
            <Button asChild>
              <Link to="/patients">
                Patients <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to="/genetic-review">
                Genetic review <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
        <dl
          aria-label="Summary"
          className="glass-card grid grid-cols-2 gap-2 rounded-[20px] p-2 md:col-start-2 lg:col-span-2 xl:grid-cols-4"
        >
          <Tile label="Patients" value={rows?.length} />
          <Tile
            label="Active pregnancies"
            value={rows?.filter((r) => r.pregnancy_status === 'active').length}
          />
          <Tile label="Not linked yet" value={rows?.filter((r) => !r.linked).length} />
          <Tile label="Genetic reviews waiting" value={queue.data?.length} />
        </dl>
        <div className="md:col-span-2 lg:col-span-1">
          <Inbox panel onMore={openInbox} />
        </div>
        <section
          aria-labelledby="patients-heading"
          className="glass-card flex flex-col gap-3 rounded-[20px] p-4 md:col-span-2"
        >
          <h2 id="patients-heading" className="text-lg">
            Patients
          </h2>
          <PatientList preview={10} panel />
        </section>
      </div>
    </section>
  )
}

/** Patient list page: on tablets and laptops it fills the stage; the filters sit in their own
 * glass panel and only the table scrolls (DEC-119). */
export function PatientsPage() {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1>Patients</h1>
        <NewPatientLink />
      </div>
      <PatientList panel />
    </section>
  )
}

/** §8.1 / UX_FLOWS D3: create the record, then invite from the patient's page. */
export function NewPatientPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  return (
    <section className="flex flex-col gap-6">
      <h1>New patient</h1>
      <p className="text-muted">Use test data only (research prototype).</p>
      <PatientForm
        initial={{ name: '', age: '', notes: '' }}
        submitLabel="Save"
        onCancel={() => void navigate('/patients')}
        onSubmit={async (input) => {
          const created = await api.post<PatientDetail>('/doctor/patients', input)
          void qc.invalidateQueries({ queryKey: ['doctor-patients'] })
          void navigate(`/patients/${created.id}`)
        }}
      />
    </section>
  )
}
