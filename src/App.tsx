import { useState } from 'react'
import { CharacterScreen } from './components/CharacterScreen'
import { QuestsScreen } from './components/QuestsScreen'
import { TabNav } from './components/TabNav'
import type { TabItem } from './components/TabNav'

type TabId = 'character' | 'quests'

const TABS: readonly TabItem<TabId>[] = [
  { id: 'character', label: 'Character' },
  { id: 'quests', label: 'Quests' },
]

function App() {
  const [activeTab, setActiveTab] = useState<TabId>('character')

  return (
    <div className="min-h-svh">
      <header className="border-b border-primary/20 px-4 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-3">
          <h1 className="font-display text-2xl font-bold tracking-widest text-primary">
            ALTER EGO
          </h1>
          <TabNav tabs={TABS} activeId={activeTab} onChange={setActiveTab} label="Main sections" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
          {activeTab === 'character' ? <CharacterScreen /> : <QuestsScreen />}
        </div>
      </main>
    </div>
  )
}

export default App
