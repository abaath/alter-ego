import type { CSSProperties } from 'react'
import { ATTRIBUTES } from '../data/attributes'
import { SKILLS } from '../data/skills'
import { skillState } from '../game/skills'
import type { AttributeDefinition } from '../types/character'
import type { GameState, Skill, SkillState } from '../types/game'
import { ATTRIBUTE_ICONS } from './attributeIcons'
import { SkillNode } from './SkillNode'
import { SkillTrail } from './skillTree/SkillTrail'
import { StartGate } from './skillTree/StartGate'
import { TREE_LAYOUT, baseSegment, gateFanSegments, nodeLeft, tierSegment } from './skillTree/skillTreeLayout'
import { Frame } from './ui/Frame'

interface SkillTreeProps {
  state: GameState
  onUnlock: (skillId: string) => void
}

interface BranchData {
  attribute: AttributeDefinition
  skills: { skill: Skill; current: SkillState }[]
}

/**
 * Temple-map skill tree that grows upward from a start gate.
 * Wide (lg+): five branch columns joined to one central gate by a fan of trails.
 * Narrow: each branch is its own track with slabs zig-zagging over an S-shaped trail.
 * Every branch stays a <section> with an <ol> in tier order for screen readers.
 */
export function SkillTree({ state, onUnlock }: SkillTreeProps) {
  const branches: BranchData[] = ATTRIBUTES.map((attribute) => ({
    attribute,
    skills: SKILLS.filter((skill) => skill.attribute === attribute.key)
      .sort((a, b) => a.tier - b.tier)
      .map((skill) => ({ skill, current: skillState(skill, state) })),
  }))

  const fan = gateFanSegments(branches.length).map((segment, index) => ({
    segment,
    status: branches[index].skills[0].current.status,
  }))

  return (
    <Frame chamfer="lg" className="px-4 pb-4 pt-6 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-5 lg:items-end lg:gap-0">
        {branches.map((branch) => (
          <Branch key={branch.attribute.key} branch={branch} onUnlock={onUnlock} />
        ))}
      </div>
      <div aria-hidden="true" className="hidden lg:block">
        <SkillTrail pieces={fan} className="h-16" />
        <div className="flex justify-center">
          <StartGate size="lg" />
        </div>
      </div>
    </Frame>
  )
}

function Branch({ branch, onUnlock }: { branch: BranchData; onUnlock: (skillId: string) => void }) {
  const Icon = ATTRIBUTE_ICONS[branch.attribute.key]
  const headingId = `branch-${branch.attribute.key}`

  return (
    <section aria-labelledby={headingId}>
      <h3
        id={headingId}
        className="mb-5 flex items-center justify-center gap-2 font-display font-semibold tracking-wider text-primary"
      >
        <Icon size={18} aria-hidden="true" />
        {branch.attribute.label}
      </h3>
      {/* DOM order is tier 1, 2, 3; flex-col-reverse draws tier 1 at the bottom so the tree grows up. */}
      <ol className="flex flex-col-reverse">
        {branch.skills.map(({ skill, current }) => {
          const tier = skill.tier
          const position = {
            '--x-n': `${nodeLeft('narrow', tier)}%`,
            '--w-n': `${TREE_LAYOUT.narrow.nodeWidth}%`,
            '--x-w': `${nodeLeft('wide', tier)}%`,
            '--w-w': `${TREE_LAYOUT.wide.nodeWidth}%`,
          } as CSSProperties
          // The trail drawn under this slab leads up to it, so it takes this slab's status.
          const below = { status: current.status }
          return (
            <li key={skill.id}>
              <div style={position} className="ml-[var(--x-n)] w-[var(--w-n)] lg:ml-[var(--x-w)] lg:w-[var(--w-w)]">
                <SkillNode skill={skill} state={current} onUnlock={() => onUnlock(skill.id)} />
              </div>
              {tier === 1 ? (
                <SkillTrail pieces={[{ segment: baseSegment('narrow'), ...below }]} className="h-10 lg:hidden" />
              ) : (
                <>
                  <SkillTrail
                    pieces={[{ segment: tierSegment('narrow', (tier - 1) as 1 | 2), ...below }]}
                    className="h-10 lg:hidden"
                  />
                  <SkillTrail
                    pieces={[{ segment: tierSegment('wide', (tier - 1) as 1 | 2), ...below }]}
                    className="hidden h-8 lg:block"
                  />
                </>
              )}
            </li>
          )
        })}
      </ol>
      <div aria-hidden="true" className="flex justify-center lg:hidden">
        <StartGate size="sm" />
      </div>
    </section>
  )
}
