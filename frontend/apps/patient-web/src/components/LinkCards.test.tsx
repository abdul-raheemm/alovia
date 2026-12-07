import { cleanup, render, screen } from '@testing-library/react'
import { CalendarDays } from 'lucide-react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'

import { PageCard, SourceCard } from './LinkCards'

afterEach(cleanup)

describe('PageCard', () => {
  it('is one link named by its label, to the page', () => {
    render(
      <MemoryRouter>
        <PageCard to="/calendar" icon={CalendarDays} label="Open the calendar" />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Open the calendar' })).toHaveAttribute(
      'href',
      '/calendar',
    )
  })
})

describe('SourceCard', () => {
  it('opens an http(s) source in a new tab, named by publisher and title', () => {
    render(<SourceCard href="https://www.nhs.uk/a" publisher="NHS (UK)" title="Heartburn" />)
    const link = screen.getByRole('link', { name: /NHS \(UK\).*Heartburn.*opens in a new tab/ })
    expect(link).toHaveAttribute('href', 'https://www.nhs.uk/a')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noreferrer')
  })

  it('falls back to the domain when there is no publisher', () => {
    render(<SourceCard href="https://www.example.gov.in/page" title="Helplines" />)
    expect(screen.getByRole('link', { name: /example\.gov\.in/ })).toBeInTheDocument()
  })

  it('never links a non-http source, but still shows it', () => {
    render(<SourceCard href="javascript:alert(1)" publisher="X" title="Bad" />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('Bad')).toBeInTheDocument()
  })
})
