import type { CSSProperties } from 'react'
import { ATTRIBUTES } from '../../data/attributes'
import { SKILLS } from '../../data/skills'
import { levelFromXp } from '../../game/level'
import { skillState } from '../../game/skills'
import type { GameState, Skill, SkillStatus } from '../../types/game'
import { ATTRIBUTE_ICONS } from '../attributeIcons'
import { SkillNode } from '../SkillNode'
import { Frame } from '../ui/Frame'
import type { Box } from './organicLayout'
import {
  LIMB_WIDTHS,
  ORGANIC_BRANCHES,
  ORGANIC_CANVAS,
  TRUNK,
  TRUNK_WIDTH,
  branchLabelBox,
  slabBox,
} from './organicLayout'
import { OrganicVein, VeinBloomFilter } from './SkillTrail'
import { StartGate } from './StartGate'
import { cubicPath, taperedRibbon } from './treeGeometry'
import { MilestoneSummary, OrganicMilestones } from './TrunkMilestones'

const BLOOM_ID = 'skill-tree-vein-bloom'

/** Canvas coordinates to percentages, so HTML slabs line up with the SVG at any width. */
function placement(box: Box): CSSProperties {
  return {
    left: `${(box.x / ORGANIC_CANVAS.width) * 100}%`,
    top: `${(box.y / ORGANIC_CANVAS.height) * 100}%`,
    width: `${(box.width / ORGANIC_CANVAS.width) * 100}%`,
    height: `${(box.height / ORGANIC_CANVAS.height) * 100}%`,
  }
}

interface OrganicTreeProps {
  state: GameState
  onUnlock: (skillId: string) => void
}

/**
 * Wide layout: an organic tree growing from the START gate. Trunk and limbs are tapered ribbons with
 * glowing veins (aria-hidden SVG); the slabs are real buttons placed absolutely at tested positions.
 * Each branch is still a <section> with a heading and an <ol> in tier order.
 */
export function OrganicTree({ state, onUnlock }: OrganicTreeProps) {
  const level = levelFromXp(state.character.totalXp)
  const branches = ORGANIC_BRANCHES.map((layout) => {
    const skills = SKILLS.filter((skill) => skill.attribute === layout.attribute).sort((a, b) => a.tier - b.tier)
    return { layout, skills: skills.map((skill) => ({ skill, current: skillState(skill, state) })) }
  })
  const allStatuses = branches.flatMap((b) => b.skills.map((s) => s.current.status))
  const trunkStatus: SkillStatus = allStatuses.includes('unlocked')
    ? 'unlocked'
    : allStatuses.includes('available')
      ? 'available'
      : 'locked'

  return (
    <Frame chamfer="lg" className="p-6">
      <MilestoneSummary level={level} />
      <div className="relative w-full" style={{ aspectRatio: `${ORGANIC_CANVAS.width} / ${ORGANIC_CANVAS.height}` }}>
        <svg
          viewBox={`0 0 ${ORGANIC_CANVAS.width} ${ORGANIC_CANVAS.height}`}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <VeinBloomFilter id={BLOOM_ID} />
          <OrganicVein
            ribbon={taperedRibbon(TRUNK, TRUNK_WIDTH.base, TRUNK_WIDTH.top, 24)}
            centerline={cubicPath(TRUNK)}
            status={trunkStatus}
            index={0}
            bloomFilterId={BLOOM_ID}
          />
          {branches.map(({ layout, skills }, branchIndex) => (
            <g key={layout.attribute}>
              {layout.twigs.map((twig, i) => (
                <OrganicVein
                  key={`twig-${i}`}
                  ribbon={taperedRibbon(twig, 6, 1.5, 8)}
                  centerline={cubicPath(twig)}
                  status={skills[1].current.status}
                  index={branchIndex + 2}
                  bloomFilterId={BLOOM_ID}
                />
              ))}
              {layout.segments.map((segment, i) => (
                <OrganicVein
                  key={`limb-${i}`}
                  ribbon={taperedRibbon(segment, LIMB_WIDTHS[i][0], LIMB_WIDTHS[i][1], 16)}
                  centerline={cubicPath(segment)}
                  // The limb leading up to a slab takes that slab's status.
                  status={skills[i].current.status}
                  index={branchIndex + i + 1}
                  bloomFilterId={BLOOM_ID}
                />
              ))}
            </g>
          ))}
          <OrganicMilestones level={level} />
        </svg>

        <div aria-hidden="true" className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
          <StartGate size="lg" />
        </div>

        {branches.map(({ layout, skills }, branchIndex) => (
          <Branch
            key={layout.attribute}
            attribute={layout.attribute}
            skills={skills}
            branchIndex={branchIndex}
            onUnlock={onUnlock}
          />
        ))}
      </div>
    </Frame>
  )
}

function Branch({
  attribute,
  skills,
  branchIndex,
  onUnlock,
}: {
  attribute: Skill['attribute']
  skills: { skill: Skill; current: ReturnType<typeof skillState> }[]
  /** Same stagger base as this branch's veins, so each slab breathes with the limb leading up to it. */
  branchIndex: number
  onUnlock: (skillId: string) => void
}) {
  const definition = ATTRIBUTES.find((a) => a.key === attribute)!
  const Icon = ATTRIBUTE_ICONS[attribute]
  const headingId = `branch-${attribute}`
  return (
    // Not positioned itself, so the heading and slabs are placed relative to the canvas.
    <section aria-labelledby={headingId}>
      <h3
        id={headingId}
        style={placement(branchLabelBox(attribute))}
        className="absolute flex items-center justify-center gap-2 font-display text-sm font-semibold tracking-wider text-primary-text"
      >
        <Icon size={16} aria-hidden="true" />
        {definition.label}
      </h3>
      <ol>
        {skills.map(({ skill, current }) => (
          <li
            key={skill.id}
            style={placement(slabBox(attribute, skill.tier))}
            className={`absolute flex ${skill.tier === 3 ? 'items-end' : 'items-center'}`}
          >
            <SkillNode
              skill={skill}
              state={current}
              capstone={skill.tier === 3}
              glowIndex={branchIndex + skill.tier}
              onUnlock={() => onUnlock(skill.id)}
            />
          </li>
        ))}
      </ol>
    </section>
  )
}
