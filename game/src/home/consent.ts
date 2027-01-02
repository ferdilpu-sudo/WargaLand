import { check } from './plan.ts'

// Each new participation replaces the receipt and starts private.
export function setSharing(receipt: { start: number; shared?: boolean } | undefined, value: object) {
  const { start, share } = value as { start?: unknown; share?: unknown }
  check(receipt && receipt.start === start && typeof share === 'boolean', 'Periksa kenangan acara.')
  check(!!receipt.shared !== share, 'Pilihan sudah tersimpan.')
  receipt.shared = share
}
