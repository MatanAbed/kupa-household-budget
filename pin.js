/** גיבוב של קוד PIN (SHA-256 עם מלח). זו נעילת פרטיות בלבד — הנתונים עצמם לא מוצפנים. */
export async function hashPin(pin, salt) {
  const text = `${salt}:${pin}`
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  let h = 5381; for (const c of text) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0
  return 'f' + h.toString(16)
}
export const newSalt = () => Math.random().toString(36).slice(2, 12)
