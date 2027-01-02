import { address, type Command, type State } from './state.ts'
import { minutesLeft, status, statuses } from './garden.ts'
import { needsOf, suggest } from './needs.ts'
import type { Fixture } from './objects.ts'
import { complete, openSites, projectAt, quote } from './terrace.ts'
import { activeOrder } from './warung.ts'
import { whereabouts } from './harjo.ts'
import { dayLength } from './clock.ts'

export type Hint = { place: Fixture; text: string; label: string }

function gardenHint(s: State, at: number): Hint | undefined {
  const place = 'garden'
  if (!s.garden)
    return s.goal === 'kebun'
      ? { place, text: 'Patok kuning di halaman menandai kebunmu. Buka tanahnya sekarang.', label: 'Buka kebun' }
      : undefined
  const list = statuses(s, at)
  if (list.includes('ripe')) return { place, text: 'Singkongmu siap dipanen. Ketuk tanamannya di halaman.', label: 'Ke kebun' }
  if (list.includes('dry')) return { place, text: 'Bibitmu perlu air. Ketuk petak yang kering.', label: 'Ke kebun' }
  if (list.includes('empty')) return { place, text: 'Masih ada petak kosong. Ketuk tanahnya untuk menanam.', label: 'Ke kebun' }
}
function terraceHint(s: State, at: number): Hint | undefined {
  const place = 'terrace'
  if (!s.terrace)
    return s.goal === 'teras' && quote(s, [false, false, false]).left >= 0
      ? { place, text: 'Uangmu cukup untuk membangun teras.', label: 'Ke patok teras' }
      : undefined
  if (s.terrace.done) return
  const project = projectAt(s.plot)
  return project && complete(project, at)
    ? { place, text: 'Terasmu selesai dibangun. Resmikan di tempatnya.', label: 'Ke teras' }
    : { place, text: 'Terasmu sedang dibangun. Lihat tugas berikutnya.', label: 'Ke teras' }
}

// The one thing worth doing next. Players can always ignore it and walk somewhere else.
export function hint(s: State, at: number): Hint {
  const n = needsOf(s, at)
  if (Math.min(n.fed, n.energy, n.clean, n.mood) < suggest)
    return { place: 'balai', text: 'Badanmu perlu dipulihkan. Warga balai membantu gratis.', label: 'Ke balai warga' }
  const order = activeOrder(s, at)
  if (order && s.bag >= order.quantity)
    return { place: 'warung', text: 'Pesanan Bu Sari sudah lengkap di tasmu.', label: 'Antar ke warung' }
  const own = gardenHint(s, at) ?? terraceHint(s, at)
  if (own) return own
  if (s.bag) return { place: 'warung', text: 'Ada singkong di tasmu. Bu Sari membelinya.', label: 'Ke warung Bu Sari' }
  if (s.harjo?.met !== Math.floor(at / dayLength))
    return { place: 'harjo', text: `Pak Harjo ada di ${whereabouts(at).place}. Sapa dia.`, label: 'Temui Pak Harjo' }
  if (s.chest) return { place: 'chest', text: 'Petimu masih berisi singkong. Ambil untuk dijual.', label: 'Ke peti' }
  return { place: 'help', text: 'Lihat papan kerja bakti di samping halamanmu.', label: 'Ke papan kerja bakti' }
}

// Actions that belong to a place. The player walks there first.
export function placeOf(key: string): Fixture | undefined {
  if (key.startsWith('aid-')) return 'balai'
  const places: Record<string, Fixture> = {
    wash: 'well',
    rest: 'bed',
    wake: 'bed',
    cook: 'chest',
    withdraw: 'chest',
    deposit: 'chest',
    withdrawAll: 'chest',
    till: 'garden',
  }
  return places[key]
}

// What a tap does on arrival. Text explains why nothing happened, undefined opens the panel.
export function deed(s: State, id: Fixture, sample: number | undefined, at: number): Command | string | undefined {
  if (s.stage !== 'home') return
  if (id === 'well') return { action: 'wash' }
  if (id !== 'garden') return
  if (!s.garden) return { action: 'till' }
  if (sample === undefined) return
  const bed = s.garden[sample]
  const state = status(bed, at)
  if (state === 'growing') return `Masih tumbuh · ${minutesLeft(bed!, at)} menit lagi`
  return { action: { empty: 'plant', dry: 'water', ripe: 'harvest' }[state], value: sample }
}

export type Mark = { id: Fixture; label: string; hot: boolean }
export function marks(s: State, inside: boolean, at: number): Mark[] {
  if (s.stage !== 'home') return []
  const next = hint(s, at).place
  const list: [Fixture, string][] = inside
    ? [
        ['bed', 'Kasur'],
        ['chest', 'Peti'],
        ['exit', 'Keluar'],
      ]
    : [
        ['enter', 'Rumahmu'],
        ['warung', 'Warung Bu Sari'],
        ['harjo', 'Pak Harjo'],
        ['balai', 'Balai warga'],
        ['well', 'Sumur'],
        ['help', 'Kerja bakti' + (openSites(s.plot).length ? ' · ' + address(openSites(s.plot)[0].plot) : '')],
      ]
  if (!inside && (s.garden || s.goal === 'kebun')) {
    const ripe = statuses(s, at).filter((x) => x === 'ripe').length
    list.push(['garden', ripe ? `Kebun · ${ripe} siap panen` : 'Kebun'])
  }
  // The planned terrace is usually right before the door, so its name only appears when it matters.
  if (!inside && (next === 'terrace' || (s.terrace && !s.terrace.done))) list.push(['terrace', 'Teras'])
  return list.map(([id, label]) => ({ id, label, hot: id === next || (id === 'exit' && !['bed', 'chest'].includes(next)) }))
}

// Floating text above the player after work or a sale.
export function gain(before: State, after: State) {
  const xp = (after.xp?.exploration ?? 0) - (before.xp?.exploration ?? 0)
  if (xp > 0) return '+' + xp + ' XP Menjelajah'
  const money = after.balance - before.balance
  const roots = after.bag - before.bag
  if (money > 0) return '+Rp' + money.toLocaleString('id-ID')
  return roots > 0 ? `+${roots} singkong` : ''
}
