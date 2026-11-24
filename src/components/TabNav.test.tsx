// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { TabNav } from './TabNav'

type Id = 'a' | 'b' | 'c'
const TABS = [
  { id: 'a' as const, label: 'Alpha' },
  { id: 'b' as const, label: 'Beta' },
  { id: 'c' as const, label: 'Gamma' },
]

function Harness() {
  const [active, setActive] = useState<Id>('a')
  return <TabNav tabs={TABS} activeId={active} onChange={setActive} label="Sections" />
}

afterEach(cleanup)

function selected() {
  return screen.getAllByRole('tab').find((tab) => tab.getAttribute('aria-selected') === 'true')?.textContent
}

describe('TabNav', () => {
  it('is a labelled tablist where only the active tab is in the Tab order', () => {
    render(<Harness />)
    expect(screen.getByRole('tablist', { name: 'Sections' })).toBeTruthy()
    expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([0, -1, -1])
  })

  it('moves and selects with the arrow keys, wrapping at the ends, and keeps focus on the selected tab', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.tab()
    expect(document.activeElement?.textContent).toBe('Alpha')
    await user.keyboard('{ArrowRight}')
    expect(selected()).toBe('Beta')
    expect(document.activeElement?.textContent).toBe('Beta')
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(selected()).toBe('Alpha')
    await user.keyboard('{ArrowLeft}')
    expect(selected()).toBe('Gamma')
  })

  it('jumps to the first and last tab with Home and End', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.tab()
    await user.keyboard('{End}')
    expect(selected()).toBe('Gamma')
    await user.keyboard('{Home}')
    expect(selected()).toBe('Alpha')
  })

  it('selects a tab on click', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('tab', { name: 'Beta' }))
    expect(selected()).toBe('Beta')
  })
})
