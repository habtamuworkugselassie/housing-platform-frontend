<template>
  <div class="min-h-screen flex items-center justify-center bg-violet-50 py-12 px-4 sm:px-6 lg:px-8 text-gray-900">
    <div class="max-w-md w-full rounded-3xl border border-gray-200 bg-white p-8 shadow-[0_24px_60px_-30px_rgba(46,16,101,0.35)] sm:p-10 space-y-8">
      <div>
        <div class="text-center"><p class="mb-3 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />{{ $t('auth.loginEyebrow') }}</p></div><h2 class="text-center text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
          {{ $t('auth.login') }}
        </h2>
      </div>
      <GoogleSignInButton class="mt-8" @signed-in="afterSignIn" />
      <form class="mt-6 space-y-6" @submit.prevent="handleLogin">
        <!-- Email vs Phone toggle -->
        <div class="flex rounded-full border border-gray-200 bg-gray-100 p-1">
          <button
            type="button"
            :class="loginMode === 'email' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'"
            class="flex-1 rounded-full px-3 py-2 text-sm font-medium transition-colors"
            @click="loginMode = 'email'"
          >
            {{ $t('auth.loginWithEmail') }}
          </button>
          <button
            type="button"
            :class="loginMode === 'phone' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'"
            class="flex-1 rounded-full px-3 py-2 text-sm font-medium transition-colors"
            @click="loginMode = 'phone'"
          >
            {{ $t('auth.loginWithPhone') }}
          </button>
        </div>

        <div class="space-y-3">
          <div v-if="loginMode === 'email'">
            <label for="username" class="sr-only">{{ $t('auth.email') }}</label>
            <input
              id="username"
              v-model="form.username"
              type="email"
              required
              autocomplete="email"
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60 sm:text-sm"
              :placeholder="$t('auth.emailAddress')"
            />
          </div>
          <div v-else class="rounded-xl border border-gray-300 bg-white px-3 py-2">
            <label for="login-phone" class="sr-only">{{ $t('auth.phoneNumber') }}</label>
            <CountryCodePhoneInput
              id="login-phone"
              v-model:country-code="loginPhoneCountryCode"
              v-model:number="loginPhoneNumber"
              :placeholder="$t('auth.phoneNumber')"
            />
          </div>
          <div>
            <label for="password" class="sr-only">Password</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              required
              autocomplete="current-password"
              class="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60 sm:text-sm"
              :placeholder="$t('auth.password')"
            />
          </div>
        </div>

        <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-4">
          <div class="text-sm text-red-700">{{ error }}</div>
        </div>

        <div>
          <button
            type="submit"
            :disabled="loading"
            class="flex w-full items-center justify-center rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <span v-if="loading">{{ $t('common.loading') }}</span>
            <span v-else>{{ $t('auth.login') }}</span>
          </button>
        </div>

        <div class="text-center space-y-1">
          <div>
            <button
              type="button"
              data-testid="forgot-password"
              :disabled="resetSending"
              class="inline-block py-2 -my-1 text-sm font-medium text-primary-700 hover:text-primary-900 disabled:opacity-50"
              @click="sendResetLink"
            >
              {{ resetSending ? $t('auth.sending') : $t('auth.forgotPassword') }}
            </button>
          </div>
          <p v-if="resetSent" data-testid="reset-sent" role="status" class="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {{ resetSentText }}
          </p>
          <div>
            <router-link to="/register" class="inline-block py-2 -my-1 text-sm font-medium text-primary-700 hover:text-primary-900">
              {{ $t('auth.dontHaveAccount') }} {{ $t('auth.register') }}
            </router-link>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import CountryCodePhoneInput from '@/shared/components/CountryCodePhoneInput.vue'
import { joinPhone, normalizePhone } from '@/features/purchase/utils/phone'
import { accountHome } from '@/features/workspace/accountHome'
import GoogleSignInButton from '../components/GoogleSignInButton.vue'
import { authApi } from '../api/auth.api'
import { tr, trf } from '@/i18n/autoText'
import { confirmDialog } from '@/shared/dialogs'

const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const authStore = useAuthStore()

/** Company accounts and buyers land on their workspace; admins keep the dashboard. */
function defaultLanding() {
  return accountHome(authStore)
}

const loginMode = ref('email')
const loginPhoneCountryCode = ref('+251')
const loginPhoneNumber = ref('')

const form = ref({
  username: '',
  password: ''
})

const loading = ref(false)
const error = ref('')
const resetSending = ref(false)
const resetSent = ref('') // the address the link went to
const resetSentText = computed(() =>
  trf('Check your email inbox. If {{email}} has an account, a password reset link is on its way. Look in the spam folder too.', { email: resetSent.value })
)

/** Emails a reset link to the address typed above; no separate page to fill in. */
async function sendResetLink() {
  error.value = ''
  resetSent.value = ''
  const email = loginMode.value === 'email' ? form.value.username.trim() : ''
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    loginMode.value = 'email'
    error.value = tr('Type your email address above, then tap Forgot Password? again.')
    return
  }
  if (!(await confirmDialog(trf('Send a password reset link to {{email}}? Check that this is your email address.', { email })))) return
  resetSending.value = true
  try {
    await authApi.forgotPassword({ email })
    resetSent.value = email
  } catch (err) {
    error.value = err?.message || t('auth.somethingWentWrong')
  } finally {
    resetSending.value = false
  }
}

/** Where a signed-in person goes: back to what they were after, or their own portal. */
function afterSignIn(payload) {
  // A brand-new social sign-in chooses its workspace role before landing anywhere.
  if (payload?.newUser) {
    router.push({ path: '/workspace/onboarding', query: route.query.redirect ? { redirect: route.query.redirect } : {} })
    return
  }
  router.push(route.query.redirect || defaultLanding())
}

const handleLogin = async () => {
  loading.value = true
  error.value = ''

  if (loginMode.value === 'phone') {
    // 9…, 09…, 2519… and a pasted +2519… all become +2519…: the trunk zero is dropped, so
    // nobody has to know whether to type it.
    const phone =
      (loginPhoneCountryCode.value === '+251' && normalizePhone(loginPhoneNumber.value)) ||
      joinPhone(loginPhoneCountryCode.value, loginPhoneNumber.value)
    if (!phone) {
      error.value = t('auth.enterPhoneNumber')
      loading.value = false
      return
    }
    form.value.username = phone
  }

  try {
    await authStore.login(form.value)
    afterSignIn()
  } catch (err) {
    error.value = err.message || 'Invalid credentials. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
