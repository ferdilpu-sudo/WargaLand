import { now, villageTime, type Period } from '../home/clock.ts'

// Five real seconds are four village minutes.
export function startClock(change: (period: Period) => void) {
  const label = document.querySelector('#clock')!
  let shown: Period | undefined
  function tick() {
    const { period, label: time } = villageTime(now())
    label.textContent = time + ' · ' + period
    if (period !== shown) document.documentElement.dataset.period = shown = period
    change(period)
  }
  tick()
  const timer = window.setInterval(tick, 5000)
  return () => clearInterval(timer)
}
