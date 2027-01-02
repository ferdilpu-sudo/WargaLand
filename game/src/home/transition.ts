import { arrange } from './interior.ts'
import { friendship } from './friends.ts'
import { setSharing } from './consent.ts'
import { festival } from './festival.ts'
import { volunteer } from './community.ts'
import { contest } from './contest.ts'
import { nightMarket } from './fair.ts'
import { recordVisit } from './explore.ts'
import { practice } from './skills.ts'
import { chooseInterest } from './book.ts'
import { isTable, tradeChips } from './table.ts'
import { busy, isKitchen, kitchen, settleAgenda } from './kitchen.ts'
import { scheduleWater, stopWater } from './schedule.ts'
import { check, integer, validate } from './plan.ts'
import { harvest } from './harvest.ts'
import { isGarden, tend, savePattern } from './garden.ts'
import { care, isCare, labor, passTime } from './needs.ts'
import { isVisit, visit } from './harjo.ts'
import { isTrade, trade } from './warung.ts'
import { now } from './clock.ts'
import { construct, isBuild } from './terrace.ts'
import type { Project, State, Command } from './state.ts'
function inventory(s: State, action: string, value: unknown) {
  if (action === 'goal') {
    check(value === 'teras' || value === 'kebun')
    s.goal = value
    s.stage = 'home'
  } else if (action === 'deposit') {
    const n = integer(value, s.bag, 1)
    s.bag -= n
    s.chest += n
  } else {
    check(action === 'withdraw')
    const n = integer(value, s.chest, 1)
    s.bag += n
    s.chest -= n
  }
}
function build(s: State, action: string, value: unknown) {
  if (action === 'assist') {
    delete s.placed
    s.stage = 'bed'
    return
  }
  switch (s.stage) {
    case 'foundation':
    case 'structure': {
      const foundation = s.stage === 'foundation'
      check(action === (foundation ? 'mark' : 'panel'))
      // A null/omitted value is the original automatic stage action.
      if (value != null) {
        const index = integer(value, 3)
        check(index === (s.placed ?? 0), 'Ikuti tanda kuning berikutnya.')
        if (index < 3) {
          s.placed = index + 1
          return
        }
      }
      delete s.placed
      s.stage = foundation ? 'structure' : 'roof'
      break
    }
    case 'roof':
      check(action === 'ridge')
      s.ridge = integer(value, 1)
      s.stage = 'finish'
      break
    case 'finish':
      check(action === 'paint')
      s.paint = integer(value, 2)
      s.stage = 'bed'
      break
  }
  // Partial placements and free assistance return before the stage reward.
  practice(s, 'carpentry', 'active')
}
function live(s: State, action: string, value: unknown, at: number, project?: Project, reference?: number) {
  if (action === 'community') return setSharing(s.community, value)
  if (action === 'festival') return festival(s, value, at)
  if (action === 'contest') return contest(s, value, at)
  if (action === 'fair') return nightMarket(s, value, at)
  if (action === 'focus') return chooseInterest(s, value)
  if (isTable(action)) return tradeChips(s, action, value, at)
  if (isKitchen(action)) return kitchen(s, action, at, value, reference)
  if (action === 'savePattern') return savePattern(s)
  if (action === 'scheduleWater') {
    check(!busy(s), 'Tunggu produksi selesai.')
    return scheduleWater(s, value, at)
  }
  if (action === 'stopWater') return stopWater(s)
  passTime(s, at)
  if (isBuild(action)) {
    delete s.resting
    construct(s, action, value, at, project)
    return
  }
  check(!s.job, 'Selesaikan tugas bangunanmu dulu.')
  if (action !== 'wake') delete s.resting
  dailyAction(s, action, value, at, reference)
}

function dailyAction(s: State, action: string, value: unknown, at: number, reference?: number) {
  if (action === 'volunteer') return volunteer(s, value, at)
  if (isGarden(action)) {
    const beds = tend(s, action, value, at)
    // A full garden is one muddy job. One bed is a sixth of it.
    labor(s, action, { heavy: action === 'till', mud: action === 'water' ? 0 : beds * 2, together: true }, at)
  } else if (isTrade(action)) {
    trade(s, action, value, at, reference)
    if (action === 'deliver') labor(s, action, {}, at)
  } else if (isVisit(action)) visit(s, action, at, value)
  else if (isCare(action)) care(s, action, value, at)
  else inventory(s, action, value)
}
export function apply(
  prev: State,
  { action, value }: Command,
  at = now(),
  project?: Project,
  reference?: number,
): State {
  const s = settleAgenda(structuredClone(prev), at)
  if (action === 'avatar') {
    check(value === 'female' || value === 'male')
    s.avatar = value
  } else
    switch (s.stage) {
      case 'land':
        check(action === 'claim')
        s.plot = integer(value, 30, 1)
        s.stage = 'draft'
        break
      case 'draft':
        if (action === 'edit') s.plan = validate(value)
        else {
          check(action === 'confirm' || action === 'skip')
          s.plan = validate(s.plan)
          s.stage = action === 'skip' ? 'bed' : 'foundation'
        }
        break
      case 'bed':
        check(action === 'spawn')
        s.spawn = true
        s.stage = 'basket'
        break
      case 'basket':
        check(action === 'take')
        s.bag = 6
        s.stage = 'choice'
        break
      case 'choice':
        harvest(s, action, value)
        break
      case 'goal':
        check(action === 'goal')
        inventory(s, action, value)
        break
      case 'home':
        homeAction(s, action, value, at, project, reference)
        break
      default:
        build(s, action, value)
    }
  s.version++
  return s
}

function homeAction(s: State, action: string, value: unknown, at: number, project?: Project, reference?: number) {
  if (['draftChest', 'moveChest', 'discardChest'].includes(action)) return arrange(s, action, value)
  if (['friend', 'invites'].includes(action)) return friendship(s, action, value)
  if (action !== 'discover') live(s, action, value, at, project, reference)
  recordVisit(s, action, value, at)
}
