const directions = ['Memanjang', 'Melintang']

export function roofControls() {
  return `<h1>Pasang atap</h1>
    <p>Bandingkan arah bubungan pada rumah. Putar kamera untuk melihat sisi lain.</p>
    <div class="row" role="group" aria-label="Pratinjau bubungan">
      ${directions.map((text, i) => `<button data-roof="${i}" aria-pressed="false">${text}</button>`).join('')}
    </div>
    <p role="status" id="roof-status">Pilih arah untuk melihat pratinjau.</p>
    <button class="primary" id="install-roof" disabled>Pasang genteng</button>`
}

// Keep previews local to the current panel. Only the install button issues a command.
export function bindRoof(preview: (ridge: number) => void) {
  const install = document.querySelector<HTMLButtonElement>('#install-roof')
  if (!install) return
  const choices = document.querySelectorAll<HTMLButtonElement>('button[data-roof]')
  for (const button of choices) {
    button.onclick = () => {
      const ridge = Number(button.dataset.roof)
      preview(ridge)
      document.querySelector('main .tag span')!.textContent = 'Pratinjau'
      document.querySelector<HTMLElement>('#notice')!.hidden = true
      for (const option of choices) {
        option.setAttribute('aria-pressed', String(option === button))
        option.classList.toggle('active', option === button)
      }
      document.querySelector('#roof-status')!.textContent = ridge
        ? 'Melintang · sejajar dinding depan (4 m).'
        : 'Memanjang · sejajar dinding samping (5 m).'
      install.dataset.key = 'ridge' + ridge
      install.disabled = false
    }
  }
}
