// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AddQuestForm } from './AddQuestForm'

afterEach(cleanup)

describe('AddQuestForm', () => {
  it('does not add a quest with a blank title and explains why, linked to the field', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<AddQuestForm onAdd={onAdd} />)
    const title = screen.getByLabelText('Title')
    await user.type(title, '    ')
    await user.click(screen.getByRole('button', { name: 'Add quest' }))
    expect(onAdd).not.toHaveBeenCalled()
    expect(title.getAttribute('aria-invalid')).toBe('true')
    const errorId = title.getAttribute('aria-describedby')!
    expect(document.getElementById(errorId)?.textContent).toBe('Please enter a quest title.')
  })

  it('adds a quest with a title, then clears the form and the error', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<AddQuestForm onAdd={onAdd} />)
    await user.click(screen.getByRole('button', { name: 'Add quest' }))
    const title = screen.getByLabelText('Title')
    await user.type(title, 'Stretch for 10 minutes')
    await user.keyboard('{Enter}')
    expect(onAdd).toHaveBeenCalledTimes(1)
    expect(onAdd.mock.calls[0][0]).toMatchObject({ title: 'Stretch for 10 minutes' })
    expect((title as HTMLInputElement).value).toBe('')
    expect(title.getAttribute('aria-invalid')).toBe('false')
  })

  it('limits the title to 60 characters', () => {
    render(<AddQuestForm onAdd={vi.fn()} />)
    expect(screen.getByLabelText('Title').getAttribute('maxLength')).toBe('60')
  })
})
