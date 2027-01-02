// Movement is measured in CSS pixels so high-density touchscreens keep the same tolerance.
type Contact = Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY' | 'isPrimary' | 'button'>

export function tapGesture() {
  let start: Contact | undefined
  function cancel() {
    start = undefined
  }
  function begin(event: Contact) {
    start = event.isPrimary && event.button === 0 ? event : undefined
  }
  function move(event: Contact) {
    if (!start) return
    const distance = Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY)
    if (start.pointerId !== event.pointerId || distance > 8) cancel()
  }
  function finish(event: Contact) {
    move(event)
    const tapped = !!start && event.isPrimary && event.button === 0
    cancel()
    return tapped
  }
  return { begin, move, finish, cancel, active: () => !!start }
}
