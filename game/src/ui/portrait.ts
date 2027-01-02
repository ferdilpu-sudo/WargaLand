import './portrait.css'

export async function showPortrait(render: () => Promise<string>) {
  const dialog = document.createElement('dialog')
  dialog.id = 'portrait'
  dialog.setAttribute('aria-labelledby', 'portrait-title')
  dialog.innerHTML = `<h2 id="portrait-title">Foto bersama Pak Harjo</h2>
    <p role="status">Menyiapkan foto…</p>
    <form method="dialog"><button>Tutup</button></form>`
  document.body.appendChild(dialog)
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  dialog.showModal()
  const status = dialog.querySelector('p')!
  try {
    const url = await render()
    if (!dialog.open) return
    const image = new Image()
    image.alt = 'Kamu dan Pak Harjo di depan papan alamat rumahmu'
    image.src = url
    const link = document.createElement('a')
    link.download = 'WargaLand-Sahabat.png'
    link.href = url
    link.textContent = 'Unduh PNG'
    dialog.insertBefore(image, status)
    status.textContent = 'Foto pribadi. Unduh untuk menyimpannya di perangkat.'
    const form = dialog.querySelector('form')!
    form.insertBefore(link, form.firstChild)
  } catch {
    status.textContent = 'Foto belum bisa dibuat. Tutup lalu coba lagi.'
  }
}
