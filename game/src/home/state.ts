import type { Motif } from './plate.ts'
import type { Meals } from './menu.ts'
import { initial, type Plan } from './plan.ts'
export const stages = [
  'land',
  'draft',
  'foundation',
  'structure',
  'roof',
  'finish',
  'bed',
  'basket',
  'choice',
  'goal',
  'home',
] as const
export type TerraceStyle = { finish: number; motif: number }
export type Stage = (typeof stages)[number]
export type Adult = 'female' | 'male'
// Planting time in server seconds. An empty bed is null.
export type Bed = { planted: number; watered: boolean } | null
// Four conditions from 0 to 100, the last active time and the current run of identical work.
export type Needs = {
  fed: number
  energy: number
  clean: number
  mood: number
  at: number
  job?: string
  streak?: number
  worked?: number
}
// Private memory of one neighbour. Topics are the lines this resident has already heard.
export type Harjo = {
  closeness: number
  day: number
  points: number
  topics: string[]
  last?: string
  met?: number
  hosted: number
  invitedDay?: number
  snack?: 'accepted' | 'shared' | 'done'
  motif?: Motif
  gift?: 'pot' | 'lapak'
}
// One terrace task. Lease is the time until which another worker cannot take it over.
export type Task = { npc: boolean; started: number; lease: number; finished: number | null; mine: boolean }
export type Project = { plot: number; help?: boolean; tasks: Task[] }
export type State = {
  chestDraft?: number
  chestSlot?: number
  noInvites?: boolean
  avatar?: Adult
  version: number
  plot: number | null
  placed?: number
  stage: Stage
  plan: Plan
  ridge: number
  paint: number
  spawn: boolean
  bag: number
  chest: number
  lastConsignment?: { ticket: number; unit: number; cassava: number; returned?: number }
  plantingPattern?: number[]
  meals?: Meals
  xp?: { trading?: number; cooking?: number; farming?: number; carpentry?: number; exploration?: number }
  discoveries?: Partial<Record<import('./village.ts').Site, number>>
  interest?: 'stall' | 'kitchen' | 'customers' | 'stories' | 'volunteering' | 'friend' | 'bestFriend' | 'savings' | keyof NonNullable<State['xp']>
  homeStall?: boolean
  listing?: Listing
  purchase?: { plot: number; unit: number; ticket: number; fee: number; at: number }
  margins?: { unit: number; fee: number; cassava: number; at: number }[]
  sale?: { plot: number; unit: number; fee: number; at: number }
  oil?: number
  chips?: number
  chipBag?: number
  parcel?: number
  batch?: { due: number; fromChest: number; auto?: { cassava?: number; unit: number; due: number; stopped?: boolean }; result?: "cancelled" | "parcel" | "chest" | "held" | "listed" }
  feast: number
  firstHarvest?: { sold: number; stored: number; feast: number; income: number }
  balance: number
  goal: 'teras' | 'kebun' | null
  garden?: Bed[]
  watering?: {
    index: number
    planted: number
    due: number
    result?: 'watered' | 'manual' | 'changed' | 'cancelled'
  }[]
  // Cassava sold to the stall, the reserved order and the number of orders delivered.
  supplied?: number
  order?: { quantity: number; due: number; unit?: number }
  lastTrade?: { action: string; quantity: number; unit: number; at: number }
  orders?: number
  kitchenOrder?: { due: number }
  kitchenOrders?: number
  lastKitchen?: { at: number; packs: number; payout: number }
  chipCustomers?: Record<string, number>
  needs?: Needs
  // Server time when the current rest is complete.
  resting?: number
  harjo?: Harjo
  // Building materials left, the terrace contract, the task in hand and the number completed.
  materials?: { ubin: number; tiang: number; panel: number }
  savedTerrace?: TerraceStyle
  community?: { shared?: boolean; start: number; task: 'sweep' | 'food'; count: number; points: number }
  festival?: { shared?: boolean; stories?: number[]; start: number; count: number; visible: boolean }
  contest?: { shared?: boolean; start: number; score: number; best: number; visible: boolean }
  fair?: { shared?: boolean; start: number; count: number; lantern: 'sunset' | 'sea' | 'off' }
  celebration?: { guest: 'harjo' | 'sari'; dish: 'cassava' | 'chips'; at: number; avatar: Adult; style: TerraceStyle }
  terrace?: { style?: TerraceStyle; started: number; done: boolean; npc: boolean[]; help?: boolean }
  job?: { plot: number; task: number; ready: number; hungry: boolean }
  built?: number
  // Goodwill from helping, with the sites already rewarded and today's count.
  harmony?: number
  helped?: { day: number; count: number; plots: number[] }
}
// Shared stock at a server time, plus what every open order has reserved.
export type Quote = { token: string; expires: number; reference: number; current: number; previous: number; closes: number; spent: number; backup: number }
export type Listing = { unit: number; quantity: number; ticket: number }
export type Offer = Listing & { plot: number; homeStall?: boolean }
export type Shop = { marketReference?: number; kitchenSlots?: number; tables?: Offer[]; stock: number; at: number; reserved: number; quote?: Quote }
export function start(): State {
  return {
    avatar: 'female',
    version: 0,
    plot: null,
    stage: 'land',
    plan: { ...initial },
    ridge: 0,
    paint: 0,
    spawn: false,
    bag: 0,
    chest: 0,
    feast: 0,
    balance: 0,
    goal: null,
  }
}
export const address = (id: number) =>
  ['Melati', 'Kenanga', 'Cempaka'][Math.floor((id - 1) / 10)] +
  ' ' +
  String(((id - 1) % 10) + 1).padStart(2, '0')
export const price = 4000
export type Command = { action: string; value?: unknown }
// How a resident without a home can get a plot.
export type Entry = 'open' | 'invite' | 'invited'
export type Memory = { plot: number; start: number; event?: 'festival' | 'contest' | 'community' }
export type Snapshot = { peers?: Peer[]; tally?: { start: number; others: number }; memories?: Memory[]; state: State; occupied: number[]; entry?: Entry; now?: number; shop?: Shop; projects?: Project[] }
export type Peer = { plot: number; status: 'incoming' | 'outgoing' | 'friend' | 'blocked' | 'free'; ticket: number }
