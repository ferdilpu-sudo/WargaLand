// The first free plot at or after a number, wrapping around the thirty plots.
export const freePlot = (id: number, occupied: number[]) =>
  Array.from({ length: 30 }, (_, i) => 1 + ((id + 29 + i) % 30)).find((n) => !occupied.includes(n))

export function previousPlot(plot: number, occupied: number[]) {
  do plot = ((plot + 28) % 30) + 1
  while (occupied.length < 30 && occupied.includes(plot))
  return plot
}
