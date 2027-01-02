import { cooking, holding } from './kitchen.ts'
import { consignmentReport } from './table.ts'
import type { State } from './state.ts'

export function pendingTasks(s: State) {
  const water = s.watering?.filter(task => !task.result).length ?? 0
  const batch = cooking(s)
  const posting = batch?.auto && !batch.auto.stopped
  return water + Number(!!batch) + Number(!!posting || holding(s))
}

function waterResult(s: State) {
  const tasks = s.watering ?? []
  const count = (result: string) => tasks.filter(t => t.result === result).length
  const lines = [
    [count('watered'), 'disiram'],
    [count('manual'), 'sudah ada air'],
    [count('changed'), 'tanaman berubah'],
    [count('cancelled'), 'dibatalkan'],
  ].filter(([n]) => n).map(([n, label]) => n + ' ' + label)
  return lines.length ? 'Penyiraman · ' + lines.join(' · ') : ''
}

function batchResult(s: State) {
  const batch = s.batch
  if (!batch) return ''
  switch (batch.result) {
    case 'cancelled': return 'Produksi dibatalkan. Dua singkong dan satu minyak dikembalikan.'
    case 'held': return 'Produksi selesai. Dua bungkus menunggu titip jual.'
    case 'listed': return 'Produksi selesai. Dua bungkus dititipkan.'
    case 'chest':
    case 'parcel': {
      const destination = batch.result === 'chest' ? 'rak peti' : 'paket klaim tanpa kedaluwarsa'
      const reason = !batch.auto ? '' : batch.auto.stopped ? 'Titip jual dibatalkan. ' : 'Meja tidak tersedia. '
      return reason + 'Dua bungkus disimpan di ' + destination + '.'
    }
    default: return batch.auto?.stopped ? 'Titip jual dibatalkan. Produksi tetap berjalan.' : ''
  }
}

export function agendaReport(s: State) {
  const water = waterResult(s)
  const batch = batchResult(s)
  const listed = s.batch?.result === 'listed'
  const sales = listed && s.batch?.auto?.cassava ? consignmentReport(s) : undefined
  const stored = s.batch?.result === 'chest' || s.batch?.result === 'parcel'
  const inventory = stored && !!(s.chips || s.parcel)
  return { water, batch, sales, inventory, listed }
}
