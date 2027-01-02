import { check, integer } from './plan.ts'
import type { State, Peer } from './state.ts'

let peers: Peer[] = []
export const neighbours = () => peers
export function setPeers(rows: Peer[] = []) {
  peers = rows
}

export function friendship(s: State, action: string, value: unknown) {
  check(s.stage === 'home' && s.plot)
  if (action === 'invites') {
    check(typeof value === 'boolean')
    s.noInvites = !value
    return
  }
  check(value && typeof value === 'object' && 'plot' in value && 'op' in value)
  check(integer(value.plot, 30, 1) !== s.plot)
  const op = value.op
  check(typeof op === 'string' && ['ask','accept','remove','block','report','unblock'].includes(op))
  if (op === 'accept' || op === 'remove') {
    check('ticket' in value)
    integer(value.ticket, Number.MAX_SAFE_INTEGER, 1)
  }
}
