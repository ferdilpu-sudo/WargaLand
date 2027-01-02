export const icon = (name: string) => '<i data-lucide="' + name + '"></i>'
export function button(key: string, label: string, style = '', disabled = false) {
  return `<button class="${style}" data-key="${key}" ${disabled ? 'disabled' : ''}>${label}</button>`
}
