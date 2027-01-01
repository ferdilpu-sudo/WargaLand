import './conflict.css'
import { bounds, conflicts, fit, issue, type Plan } from '../home/plan.ts'

export function conflictDialog(p: Plan) {
  const { w, d } = bounds(p)
  const cells = conflicts(p)
  const target = fit(p)
  const stripes = cells
    .map(({ x, z }) => `<rect x="${x}" y="${z}" width="1" height="1" fill="url(#stripes)"/>`)
    .join('')
  return `<dialog id="conflict" aria-labelledby="conflict-heading" aria-describedby="rule">
 <h2 id="conflict-heading">Batas kavling</h2>
 <p id="rule">${issue(p)} ${cells.length} petak bergaris harus dikosongkan.</p>
 <svg viewBox="0 0 12 17.6" role="img" aria-label="Denah dari atas, jalan di bawah">
 <defs>
 <pattern id="grid" patternUnits="userSpaceOnUse" width="1" height="1">
 <path d="M0 1V0H1" stroke="#426652" opacity=".55" fill="none" stroke-width=".06"/></pattern>
 <pattern id="stripes" patternUnits="userSpaceOnUse" width=".4" height=".4" patternTransform="rotate(35)">
 <rect width=".4" height=".4" fill="#a72a19"/><rect width=".15" height=".4" fill="#ffe8a0"/></pattern>
 </defs>
 <rect width="12" height="16" fill="#eddeb9"/>
 <rect x="1" y="1" width="10" height="13" fill="#d6ecc9"/>
 <rect x="${p.x}" y="${p.z}" width="${w}" height="${d}" fill="#278376"/>${stripes}
 <rect width="12" height="16" fill="url(#grid)"/>
 <rect x="${target.x}" y="${target.z}" width="${w}" height="${d}" fill="none" stroke="#132e25" stroke-width=".16" stroke-dasharray=".38 .15"/>
 <rect y="16" width="12" height="1.6" fill="#4a5d52"/>
 <text x="6" y="17.1" text-anchor="middle" fill="white" font-size=".85">Jalan</text>
 </svg>
 <p>Garis putus-putus menunjukkan posisi terdekat yang sesuai.</p>
 <form method="dialog" class="row"><button>Kembali</button><button type="button" class="primary" data-key="fit">Geser &amp; simpan</button></form>
 </dialog>`
}
