import type { CSSProperties } from 'react'
import { ATTRIBUTES } from '../../data/attributes'
import { SKILLS } from '../../data/skills'
import { levelFromXp } from '../../game/level'
import { skillState } from '../../game/skills'
import type { AttributeKey } from '../../types/character'
import type { GameState, Skill, SkillState, SkillStatus } from '../../types/game'
import { ATTRIBUTE_ICONS } from '../attributeIcons'
import { SkillNode } from '../SkillNode'
import { Frame } from '../ui/Frame'
import { ORGANIC_BRANCHES, SPINE_LAYOUT } from './organicLayout'
import { SkillTrail } from './SkillTrail'
import { StartGate } from './StartGate'
import { MilestoneSummary, SpineMilestone } from './TrunkMilestones'

/** Trunk thickness (px) beside each branch, bottom to top, so the spine tapers as it rises. */
const TRUNK_WIDTH_BY_BRANCH = [14, 12, 10, 8, 6]
/** Vein channel width (px) for: trunk-to-tier-1 limb, tier 1-to-2, tier 2-to-3 (stepped taper). */
const LIMB_CHANNEL = [9, 7, 5]
/** Milestone shown above each branch (between the same branches as on the wide trunk). */
const MILESTONE_AFTER: Partial<Record<AttributeKey, number>> = { strength: 5, discipline: 10, knowledge: 15 }

type Tier = 1 | 2 | 3

interface SpineTreeProps {
  state: GameState
  onUnlock: (skillId: string) => void
}

/** Straight piece of the trunk in the left strip, stretched to the height of its row. */
function TrunkStrip({ width, status, index }: { width: number; status: SkillStatus; index: number }) {
  return (
    <div aria-hidden="true" className="h-full w-7">
      <SkillTrail pieces={[{ segment: { fromX: 50, toX: 50 }, status }]} channelWidth={width} index={index} className="h-full" />
    </div>
  )
}

/**
 * Phone layout: a tapering trunk strip on the left (START gate at the bottom, milestones on it);
 * each branch's limb leaves the trunk and its slabs zig-zag above it, in normal document flow,
 * so nothing can overlap. Each branch is a <section> with a heading and an <ol> in tier order.
 */
export function SpineTree({ state, onUnlock }: SpineTreeProps) {
  const level = levelFromXp(state.character.totalXp)
  const branches = ORGANIC_BRANCHES.map(({ attribute }) => ({
    attribute,
    skills: SKILLS.filter((skill) => skill.attribute === attribute)
      .sort((a, b) => a.tier - b.tier)
      .map((skill) => ({ skill, current: skillState(skill, state) })),
  }))
  const statuses = branches.flatMap((b) => b.skills.map((s) => s.current.status))
  const trunkStatus: SkillStatus = statuses.includes('unlocked')
    ? 'unlocked'
    : statuses.includes('available')
      ? 'available'
      : 'locked'

  return (
    <Frame chamfer="lg" className="px-4 pb-4 pt-6">
      <MilestoneSummary level={level} />
      {/* DOM order runs bottom-up (gate, Energy ... Confidence); flex-col-reverse draws it as a growing tree. */}
      <div className="flex flex-col-reverse">
        <div aria-hidden="true" className="flex w-7 justify-center">
          <StartGate size="xs" />
        </div>
        {branches.map((branch, index) => (
          <div key={branch.attribute} className="flex flex-col-reverse">
            <SpineBranch
              attribute={branch.attribute}
              skills={branch.skills}
              trunkWidth={TRUNK_WIDTH_BY_BRANCH[index]}
              trunkStatus={trunkStatus}
              index={index}
              onUnlock={onUnlock}
            />
            {MILESTONE_AFTER[branch.attribute] !== undefined && (
              <div className="relative">
                <div className="absolute inset-y-0 left-0">
                  <TrunkStrip width={TRUNK_WIDTH_BY_BRANCH[index]} status={trunkStatus} index={index} />
                </div>
                <div className="relative">
                  <SpineMilestone milestone={MILESTONE_AFTER[branch.attribute]!} level={level} />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </Frame>
  )
}

function SpineBranch({
  attribute,
  skills,
  trunkWidth,
  trunkStatus,
  index,
  onUnlock,
}: {
  attribute: AttributeKey
  skills: { skill: Skill; current: SkillState }[]
  trunkWidth: number
  trunkStatus: SkillStatus
  index: number
  onUnlock: (skillId: string) => void
}) {
  const definition = ATTRIBUTES.find((a) => a.key === attribute)!
  const Icon = ATTRIBUTE_ICONS[attribute]
  const headingId = `branch-${attribute}`
  const { centers, slabWidth } = SPINE_LAYOUT

  return (
    <section aria-labelledby={headingId} className="grid grid-cols-[1.75rem_1fr]">
      <TrunkStrip width={trunkWidth} status={trunkStatus} index={index} />
      <div className="min-w-0 pt-4">
        <h3 id={headingId} className="mb-4 flex items-center gap-2 font-display text-sm font-semibold tracking-wider text-primary-text">
          <Icon size={16} aria-hidden="true" />
          {definition.label}
        </h3>
        {/* DOM order tier 1, 2, 3; drawn bottom-up. */}
        <ol className="flex flex-col-reverse">
          {skills.map(({ skill, current }) => {
            const tier = skill.tier as Tier
            const position: CSSProperties = {
              marginLeft: `${centers[tier] - slabWidth / 2}%`,
              width: `${slabWidth}%`,
            }
            return (
              <li key={skill.id} className={tier === 3 ? 'pt-6' : undefined}>
                <div style={position}>
                  <SkillNode
                    skill={skill}
                    state={current}
                    capstone={tier === 3}
                    glowIndex={index + tier}
                    onUnlock={() => onUnlock(skill.id)}
                  />
                </div>
                <SkillTrail
                  pieces={[
                    {
                      // Below tier 1 the limb comes in from the trunk (left edge); otherwise from the slab below.
                      segment: { fromX: tier === 1 ? 0 : centers[(tier - 1) as Tier], toX: centers[tier] },
                      status: current.status,
                    },
                  ]}
                  channelWidth={LIMB_CHANNEL[tier - 1]}
                  index={index + tier}
                  className="h-10"
                />
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
