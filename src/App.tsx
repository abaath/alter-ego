import { useState } from 'react'
import type { ComponentType } from 'react'
import { AchievementsScreen } from './components/AchievementsScreen'
import { CharacterScreen } from './components/CharacterScreen'
import { QuestsScreen } from './components/QuestsScreen'
import { SkillsScreen } from './components/SkillsScreen'
import { TabNav } from './components/TabNav'
import type { TabItem } from './components/TabNav'

type TabId = 'character' | 'quests' | 'skills' | 'achievements'

const TABS: readonly TabItem<TabId>[] = [
  { id: 'character', label: 'Character' },
  { id: 'quests', label: 'Quests' },
  { id: 'skills', label: 'Skills' },
  { id: 'achievements', label: 'Achievements' },
]

const SCREENS: Record<TabId, ComponentType> = {
  character: CharacterScreen,
  quests: QuestsScreen,
  skills: SkillsScreen,
  achievements: AchievementsScreen,
}

function App() {
  const [activeTab, setActiveTab] = useState<TabId>('character')
  const ActiveScreen = SCREENS[activeTab]

  return (
    <div className="min-h-svh">
      <header className="border-b border-primary/20 px-4 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-3">
          <h1 className="font-display text-2xl font-bold tracking-widest text-primary-text">
            ALTER EGO
          </h1>
          <TabNav tabs={TABS} activeId={activeTab} onChange={setActiveTab} label="Main sections" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
          <ActiveScreen />
        </div>
      </main>
    </div>
  )
}

export default App
