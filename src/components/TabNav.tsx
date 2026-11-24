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
    // p-1 leaves room for the 2px focus outline + 2px offset inside the scroll container, so it is never clipped.
    <div role="tablist" aria-label={label} className="flex gap-2 overflow-x-auto p-1">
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
            className={`relative isolate shrink-0 whitespace-nowrap px-4 py-2 font-display text-sm font-semibold tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              isActive ? 'text-primary-text' : 'text-secondary hover:text-fg'
            }`}
          >
            {/* Decorative layers only; the button itself stays unclipped for the focus ring. */}
            {isActive && (
              <>
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 clip-tab bg-secondary/30" />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-px top-px bottom-0 -z-10 clip-tab surface-panel bevel"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 bottom-0 h-0.5 bg-accent [clip-path:polygon(0_0,100%_0,calc(100%-3px)_100%,3px_100%)]"
                />
              </>
            )}
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
