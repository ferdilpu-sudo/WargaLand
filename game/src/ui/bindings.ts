import { inviteGuest } from './guest.ts'
import { showPortrait } from './portrait.ts'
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

// Panels are redrawn often, so one listener serves every button and select.
export function listen(dispatch: (key: string, q?: undefined, value?: number) => void, render: (mode?: 'visit' | 'party') => Promise<string>) {
  document.addEventListener('click', (e) => {
    const key = (e.target as Element).closest('button')?.dataset.key
    if (key === 'partyPhoto') return void showPortrait(() => render('party'), true)
    if (key === 'inviteGuest') return inviteGuest(() => render('visit'))
    if (key === 'portrait') return void showPortrait(render)
    if (key) dispatch(key)
  })
  document.addEventListener('change', (e) => {
    const select = e.target as HTMLSelectElement
    if (select.dataset.select) dispatch(select.dataset.select, undefined, Number(select.value))
  })
}
