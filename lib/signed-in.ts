// A note in this browser that somebody is signed in. The project pages arrive finished for
// everyone, and only a signed-in partner's browser goes on to load the app version.
const KEY = 'zup-signed-in', CHANGED = 'zup-signed-in'
export const seemsSignedIn = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
export function rememberSignedIn(on: boolean) {
  try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY) } catch { return }
  dispatchEvent(new Event(CHANGED))
}
export const onSignedIn = (f: () => void) => { addEventListener(CHANGED, f); return () => removeEventListener(CHANGED, f) }
