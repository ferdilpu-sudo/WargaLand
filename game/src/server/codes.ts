// 32 symbols without I, O, 0 and 1. Ten of them hold 50 random bits, far beyond online guessing.
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

export async function hash(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('')
}

export async function newCode() {
  const code = Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => alphabet[n % 32]).join('')
  return { code: code.slice(0, 5) + '-' + code.slice(5), hashed: await hash(code) }
}

// Accept lower case, spaces and dashes, as people retype codes.
export const hashInput = (input: string) => hash(input.toUpperCase().replace(/[^0-9A-Z]/g, ''))
