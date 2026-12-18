<template>
  <!-- How to delete an Ethio Build Connect account and its data. Google Play and the App Store link
       here, so it must be readable by someone who is not signed in and does not have the app. -->
  <div class="px-4 sm:px-6 lg:px-8 py-12 lg:py-16 max-w-3xl mx-auto">
    <p class="mb-4 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-primary-700"><span class="h-1.5 w-1.5 rounded-full bg-gold-500" aria-hidden="true" />
      {{ $t('legal.badge') }}
    </p>
    <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.06] tracking-tight text-gray-900">
      {{ $tr('Delete your account') }}
    </h1>
    <p class="mt-6 text-sm text-gray-700 leading-relaxed">
      {{ $tr('You can delete your Ethio Build Connect account, and the personal data in it, at any time. It is free and you do not need to give a reason.') }}
    </p>

    <section class="mt-10 border-t border-gray-200 pt-8">
      <h2 class="text-lg font-semibold text-gray-900">{{ $tr('In the mobile app') }}</h2>
      <ol class="mt-3 list-decimal space-y-1 ps-5 text-sm text-gray-700 leading-relaxed">
        <li>{{ $tr('Sign in and open Profile.') }}</li>
        <li>{{ $tr('Tap Delete account.') }}</li>
        <li>{{ $tr('Confirm. Your account is closed straight away.') }}</li>
      </ol>
    </section>

    <section class="mt-10 border-t border-gray-200 pt-8">
      <h2 class="text-lg font-semibold text-gray-900">{{ $tr('On this website') }}</h2>
      <ol class="mt-3 list-decimal space-y-1 ps-5 text-sm text-gray-700 leading-relaxed">
        <li>{{ $tr('Sign in, open the menu under your name and choose Profile.') }}</li>
        <li>{{ $tr('Under Delete account, choose Delete my account and confirm.') }}</li>
      </ol>
    </section>

    <section class="mt-10 border-t border-gray-200 pt-8">
      <h2 class="text-lg font-semibold text-gray-900">{{ $tr('If you cannot sign in') }}</h2>
      <p class="mt-3 text-sm text-gray-700 leading-relaxed">
        {{ $tr('Write to us from the email address or phone number of the account and ask for it to be deleted. We may ask a question to confirm the account is yours, and we delete it within 30 days.') }}
      </p>
      <a :href="deleteMailto" class="mt-2 inline-block py-2 text-sm font-semibold text-primary-700 underline hover:no-underline" data-testid="delete-account-email">{{ supportEmail }}</a>
    </section>

    <section class="mt-10 border-t border-gray-200 pt-8">
      <h2 class="text-lg font-semibold text-gray-900">{{ $tr('What is deleted') }}</h2>
      <ul class="mt-3 list-disc space-y-1 ps-5 text-sm text-gray-700 leading-relaxed">
        <li>{{ $tr('Your name, email address and phone number.') }}</li>
        <li>{{ $tr('Your password and your ability to sign in.') }}</li>
        <li>{{ $tr('Your roles and your link to any company on the platform.') }}</li>
      </ul>
    </section>

    <section class="mt-10 border-t border-gray-200 pt-8">
      <h2 class="text-lg font-semibold text-gray-900">{{ $tr('What is kept') }}</h2>
      <ul class="mt-3 list-disc space-y-1 ps-5 text-sm text-gray-700 leading-relaxed">
        <li>{{ $tr('Records of purchases, orders and payments, for as long as accounting and tax law require. They stay with the closed account, which no longer carries your name, email or phone number.') }}</li>
        <li>{{ $tr('Listings and other content that belong to a company, which stay with that company.') }}</li>
      </ul>
      <p class="mt-3 text-sm text-gray-700 leading-relaxed">
        {{ $tr('Deleting an account cannot be undone. To use Ethio Build Connect again you would register a new account.') }}
      </p>
      <p class="mt-3 text-sm text-gray-700 leading-relaxed">
        <RouterLink to="/privacy" class="font-semibold text-primary-700 underline hover:no-underline">{{ $tr('Read the privacy policy') }}</RouterLink>
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

const supportEmail = computed(
  () => import.meta.env.VITE_SUPPORT_EMAIL || 'ethiobuildconnectexpo@gmail.com'
)
const deleteMailto = computed(
  () => `mailto:${supportEmail.value}?subject=${encodeURIComponent('Delete my Ethio Build Connect account')}`
)
</script>
