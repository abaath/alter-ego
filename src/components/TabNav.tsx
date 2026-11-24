import { useRef } from 'react'
import type { KeyboardEvent } from 'react'

export interface TabItem<T extends string> {
  id: T
  label: string
}

interface TabNavProps<T extends string> {
  tabs: readonly TabItem<T>[]
  activeId: T
  onChange: (id: T) => void
  label: string
}

/** Accessible tabs: Left/Right arrows move between tabs, Home/End jump to the ends. */
export function TabNav<T extends string>({ tabs, activeId, onChange, label }: TabNavProps<T>) {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1
    let next: number
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else return

    event.preventDefault()
    onChange(tabs[next].id)
    buttonRefs.current[next]?.focus()
  }

  return (
    <div role="tablist" aria-label={label} className="flex gap-2 overflow-x-auto">
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeId
        return (
          <button
            key={tab.id}
            ref={(element) => {
              buttonRefs.current[index] = element
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`shrink-0 whitespace-nowrap border-b-2 px-3 py-2 font-display text-sm font-semibold tracking-wider focus-visible:outline-2 focus-visible:outline-primary ${
              isActive ? 'border-primary text-primary' : 'border-transparent text-secondary hover:text-fg'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
