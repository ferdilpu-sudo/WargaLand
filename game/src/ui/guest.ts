import './guest.css'

const topics = {
  'Usaha keripik': '“Dua bungkus sekali masak. Kalau mau titip jual, hitung juga minyak dan biaya pasar sebelum pasang harga.”',
  'Kerja bakti': '“Masih ingat keripik yang kamu bawa ke balai? Sejak hari itu selalu ada yang datang membawa tangga.”',
}

function conversation(dialog: HTMLDialogElement, status: HTMLElement) {
  const choices = document.createElement('div')
  choices.className = 'row'
  for (const [label, reply] of Object.entries(topics)) {
    const option = document.createElement('button')
    option.textContent = label
    option.onclick = () => { status.textContent = reply }
    choices.appendChild(option)
  }
  dialog.insertBefore(choices, status)
  status.textContent = '“Terima kasih sudah mengundangku. Mau ngobrol sambil minum teh?”'
}

export function inviteGuest(render: () => Promise<string>) {
  const dialog = document.createElement('dialog')
  dialog.id = 'guest'
  dialog.setAttribute('aria-labelledby', 'guest-title')
  dialog.innerHTML = `<h2 id="guest-title">Kunjungan Pak Harjo</h2>
    <p role="status">Izinkan Pak Harjo bertamu di ruang rumahmu sekali ini? Hanya Pak Harjo yang hadir. Peti tetap pribadi. Menutup jendela mengakhiri izin.</p>
    <form method="dialog"><button autofocus>Batal</button><button class="primary" type="button">Izinkan sekali</button></form>`
  document.body.appendChild(dialog)
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  dialog.showModal()
  const status = dialog.querySelector('p')!
  const close = dialog.querySelector('button')!
  const allow = dialog.querySelector<HTMLButtonElement>('button.primary')!
  allow.onclick = async () => {
    allow.remove()
    close.textContent = 'Akhiri kunjungan'
    close.focus()
    status.textContent = 'Menyiapkan teh…'
    try {
      const url = await render()
      if (!dialog.open) return
      const image = new Image()
      image.alt = 'Bertamu di rumah sambil menikmati teh bersama Pak Harjo'
      image.src = url
      dialog.insertBefore(image, status)
      conversation(dialog, status)
    } catch {
      status.textContent = 'Pak Harjo belum bisa datang. Tutup lalu coba lagi.'
    }
  }
}
