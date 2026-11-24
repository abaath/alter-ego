import { ATTRIBUTES } from '../data/attributes'
import { SKILLS } from '../data/skills'
import { skillState } from '../game/skills'
import type { GameState } from '../types/game'
import { ATTRIBUTE_ICONS } from './attributeIcons'
import { SkillNode } from './SkillNode'

interface SkillTreeProps {
  state: GameState
  onUnlock: (skillId: string) => void
}

/** One branch per attribute: five columns on wide screens, stacked on phones. */
export function SkillTree({ state, onUnlock }: SkillTreeProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {ATTRIBUTES.map((attribute) => {
        const Icon = ATTRIBUTE_ICONS[attribute.key]
        const branch = SKILLS.filter((skill) => skill.attribute === attribute.key).sort((a, b) => a.tier - b.tier)
        return (
          <section
            key={attribute.key}
            aria-labelledby={`branch-${attribute.key}`}
            className="rounded-2xl bg-panel p-4"
          >
            <h3 id={`branch-${attribute.key}`} className="flex items-center gap-2 font-display font-semibold text-primary">
              <Icon size={18} aria-hidden="true" />
              {attribute.label}
            </h3>
            <ol className="mt-3">
              {branch.map((skill, index) => {
                const current = skillState(skill, state)
                return (
                  <li key={skill.id}>
                    {index > 0 && (
                      <div
                        aria-hidden="true"
                        className={`mx-auto h-4 w-0.5 ${current.status === 'unlocked' ? 'bg-accent' : 'bg-primary/30'}`}
                      />
                    )}
                    <SkillNode skill={skill} state={current} onUnlock={() => onUnlock(skill.id)} />
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
