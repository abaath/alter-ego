import { useState } from 'react'
import { AttributesPanel } from './components/AttributesPanel'
import { CharacterCard } from './components/CharacterCard'
import { QuestStatsPanel } from './components/QuestStatsPanel'
import { SAMPLE_CHARACTER } from './data/sampleCharacter'
import { SAMPLE_QUEST_STATS } from './data/sampleQuestStats'

function App() {
  // Name lives in React state only; it resets on refresh until Phase 5 adds saving.
  const [name, setName] = useState(SAMPLE_CHARACTER.name)
  const character = { ...SAMPLE_CHARACTER, name }

  return (
    <div className="min-h-svh">
      <header className="border-b border-primary/20 px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h1 className="font-display text-2xl font-bold tracking-widest text-primary">
            ALTER EGO
          </h1>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2">
        <div className="space-y-6">
          <CharacterCard character={character} onRename={setName} />
          <QuestStatsPanel stats={SAMPLE_QUEST_STATS} />
        </div>
        <AttributesPanel values={character.attributes} />
      </main>
    </div>
  )
}

export default App
