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
