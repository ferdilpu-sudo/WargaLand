import { bindBuild } from './finish.ts'
import { bindGoal } from './goal.ts'
import type { Goal } from '../home/yard.ts'

type Preview = (field: 'ridge' | 'paint' | 'goal', value: number | Goal) => void

export function bindPreviews(preview: Preview, current: Goal | null) {
  bindBuild(preview)
  bindGoal((goal) => preview('goal', goal), current)
}
