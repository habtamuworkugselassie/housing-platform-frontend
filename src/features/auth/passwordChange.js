/**
 * An account that signed in with the password every seeded company account starts with must choose
 * its own before it does anything else. The server says so when it answers the sign-in
 * (`AuthResponse.passwordChangeRequired`); this keeps that answer across a reload, until the
 * password is changed or the account signs out.
 */
import { ref } from 'vue'

const KEY = 'passwordChangeRequired'

function stored() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export const mustChangePassword = ref(stored())

export function setMustChangePassword(required) {
  mustChangePassword.value = !!required
  try {
    if (required) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
  } catch {
    // Private browsing: the answer lasts for this visit only.
  }
}
