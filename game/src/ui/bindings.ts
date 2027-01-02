import { bindBuild } from './finish.ts'
import { bindGoal } from './goal.ts'
import { bindDevices, type Devices } from './devices.ts'
import { bindInvite } from './invite.ts'
import type { Goal } from '../home/yard.ts'

type Preview = (field: 'ridge' | 'paint' | 'goal', value: number | Goal) => void

export function bindPanel(preview: Preview, current: Goal | null, devices: Devices) {
  bindBuild(preview)
  bindGoal((goal) => preview('goal', goal), current)
  bindDevices(devices)
  bindInvite(devices.redeem)
}
