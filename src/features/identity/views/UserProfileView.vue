<template>
  <!-- Admins have no company workspace: their profile opens inside the admin portal, the
       shell they came from, and everyone else's inside the company portal. -->
  <component :is="authStore.isAdmin ? AdminLayout : WorkspaceLayout" v-bind="authStore.isAdmin ? {} : { active: 'profile' }">
    <div class="pb-6">
      <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <!-- Header -->
        <!-- The header sits straight on the shell background, which is dark in the admin
             portal's dark theme, so it takes the portal's own text colours there. -->
        <div class="mb-8 border-b pb-5" :class="authStore.isAdmin ? 'border-admin-line/10' : 'border-gray-200'">
          <h1 class="text-3xl font-bold" :class="authStore.isAdmin ? 'text-admin-fg' : 'text-gray-900'">{{ $t('common.profile') || 'My Profile' }}</h1>
          <p class="mt-2 text-sm" :class="authStore.isAdmin ? 'text-admin-subtle' : 'text-gray-500'">
            Manage your personal information and preferences.
          </p>
        </div>

        <!-- Content -->
        <div class="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xl shadow-black/20">
          <!-- Avatar Section -->
          <div class="p-6 sm:p-8 flex items-center gap-6 border-b border-gray-200">
            <div class="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white text-gray-900 flex items-center justify-center font-bold text-3xl shrink-0 overflow-hidden group border border-gray-200">
              <template v-if="authStore.user?.profileImageUrl">
                <img :src="mediaUrl(authStore.user.profileImageUrl)" alt="Profile" class="w-full h-full object-cover" />
              </template>
              <template v-else>
                {{ userInitials }}
              </template>
            
              <label class="absolute inset-0 bg-white0 hidden group-hover:flex items-center justify-center cursor-pointer transition-opacity z-10">
                <span class="material-icons text-gray-900 text-2xl">photo_camera</span>
                <input type="file" accept="image/*" class="hidden" @change="handleImageUpload" :disabled="isUploadingImage" />
              </label>
              <div v-if="isUploadingImage" class="absolute inset-0 bg-white0 flex items-center justify-center z-20">
                <span class="material-icons text-gray-900 animate-spin">autorenew</span>
              </div>
            </div>
            <div>
              <h2 class="text-xl font-semibold text-gray-900">{{ profile.firstName }} {{ profile.lastName }}</h2>
              <p class="text-gray-500">{{ profile.email }}</p>
              <div class="mt-2 text-xs divide-x divide-white/20">
                <span v-for="(role, idx) in userRoles" :key="idx" class="px-2 first:pl-0 font-medium text-gray-900 uppercase tracking-wider">
                  {{ role }}
                </span>
              </div>
            </div>
          </div>

          <!-- What is saved, read-only; the form opens in a pop-up (docs/BOUNDARIES.md, rule 4). -->
          <div class="p-6 sm:p-8 space-y-6">
            <!-- The photo is changed on the page (the avatar above), so its messages show here. -->
            <div v-if="imageSuccess" class="p-4 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm">
              {{ imageSuccess }}
            </div>
            <div v-if="imageError" role="alert" class="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">
              {{ imageError }}
            </div>

            <dl class="grid grid-cols-1 sm:grid-cols-2 gap-6" data-testid="profile-summary">
              <div>
                <dt class="block text-sm font-medium text-gray-600 mb-1.5">{{ $t('auth.firstName') || 'First Name' }}</dt>
                <dd class="text-gray-900 sm:text-sm break-words">{{ profile.firstName || '—' }}</dd>
              </div>
              <div>
                <dt class="block text-sm font-medium text-gray-600 mb-1.5">{{ $t('auth.lastName') || 'Last Name' }}</dt>
                <dd class="text-gray-900 sm:text-sm break-words">{{ profile.lastName || '—' }}</dd>
              </div>
              <div class="sm:col-span-2">
                <dt class="block text-sm font-medium text-gray-600 mb-1.5">{{ $t('auth.email') || 'Email Address' }}</dt>
                <dd class="text-gray-900 sm:text-sm break-words">{{ profile.email || '—' }}</dd>
              </div>
              <div class="sm:col-span-2">
                <dt class="block text-sm font-medium text-gray-600 mb-1.5">{{ $t('auth.phoneNumber') }}</dt>
                <dd class="text-gray-900 sm:text-sm break-words">{{ profile.phoneNumber || '—' }}</dd>
              </div>
            </dl>

            <div class="pt-6 border-t border-gray-200 flex justify-end">
              <PopUpForm :label="$t('profile.editProfile')" :title="$t('profile.editProfile')" testid="profile-edit" button-class="btn btn-primary" :closeable="!isSubmitting" @open="openForm">
                <form @submit.prevent="handleUpdateProfile" class="space-y-6" data-testid="profile-form">
                  <div v-if="successMessage" class="p-4 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm">
                    {{ successMessage }}
                  </div>
          
                  <div v-if="errorMessage" role="alert" data-testid="profile-error" class="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">
                    {{ errorMessage }}
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label class="block text-sm font-medium text-gray-600 mb-1.5">{{ $t('auth.firstName') || 'First Name' }}</label>
                      <input
                        v-model="formData.firstName"
                        type="text"
                        required
                        class="block w-full rounded-lg border-0 py-2.5 px-4 bg-white text-gray-900 ring-1 ring-inset ring-gray-200 focus:ring-2 focus:ring-inset focus:ring-primary-500 sm:text-sm shadow-sm transition-shadow"
                      />
                    </div>
                    <div>
                      <label class="block text-sm font-medium text-gray-600 mb-1.5">{{ $t('auth.lastName') || 'Last Name' }}</label>
                      <input
                        v-model="formData.lastName"
                        type="text"
                        required
                        class="block w-full rounded-lg border-0 py-2.5 px-4 bg-white text-gray-900 ring-1 ring-inset ring-gray-200 focus:ring-2 focus:ring-inset focus:ring-primary-500 sm:text-sm shadow-sm transition-shadow"
                      />
                    </div>
                    <div class="sm:col-span-2">
                      <label class="block text-sm font-medium text-gray-600 mb-1.5">{{ $t('auth.email') || 'Email Address' }}</label>
                      <input
                        v-model="formData.email"
                        type="email"
                        disabled
                        class="block w-full rounded-lg border-0 py-2.5 px-4 bg-white text-gray-500 ring-1 ring-inset ring-gray-200 sm:text-sm opacity-70 cursor-not-allowed"
                      />
                      <p class="mt-1.5 text-xs text-gray-500">Email cannot be changed once registered.</p>
                    </div>
                    <div class="sm:col-span-2">
                      <label class="block text-sm font-medium text-gray-600 mb-1.5">{{ $t('auth.phoneNumber') }}</label>
                      <input
                        v-model="formData.phoneNumber"
                        type="tel"
                        class="block w-full rounded-lg border-0 py-2.5 px-4 bg-white text-gray-900 ring-1 ring-inset ring-gray-200 focus:ring-2 focus:ring-inset focus:ring-primary-500 sm:text-sm shadow-sm transition-shadow"
                      />
                    </div>
                  </div>

                  <div class="pt-6 border-t border-gray-200 flex justify-end">
                    <button
                      type="submit"
                      :disabled="isSubmitting"
                      class="btn btn-primary"
                    >
                      <span v-if="isSubmitting" class="material-icons animate-spin mr-2 text-[18px]">autorenew</span>
                      {{ $t('common.save') || 'Save Changes' }}
                    </button>
                  </div>
                </form>
              </PopUpForm>
            </div>
          </div>
        </div>

        <ProfilePasswordCard />
        <ProfilePaymentCard />

        <!-- Danger zone: delete account -->
        <div class="mt-6 rounded-2xl border border-red-200 bg-red-500/5 p-6">
          <h2 class="text-lg font-semibold text-gray-900">{{ $t('profile.deleteTitle') }}</h2>
          <p class="mt-1 text-sm text-gray-500">{{ $t('profile.deleteHelp') }}</p>
          <p v-if="deleteError" class="mt-3 text-sm text-red-300">{{ deleteError }}</p>
          <div class="mt-4">
            <button
              type="button"
              :disabled="isDeleting"
              class="inline-flex items-center rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
              @click="handleDeleteAccount"
            >
              <span v-if="isDeleting" class="material-icons animate-spin mr-2 text-[18px]">autorenew</span>
              {{ $t('profile.deleteButton') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </component>
</template>

<script setup>
import { confirmDialog } from '@/shared/dialogs'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import AdminLayout from '@/features/admin/components/AdminLayout.vue'
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import api, { mediaUrl, sanitizeProfileImageUrl } from '@/shared/api/client'
import ProfilePasswordCard from '../components/ProfilePasswordCard.vue'
import ProfilePaymentCard from '../components/ProfilePaymentCard.vue'
import PopUpForm from '@/shared/components/PopUpForm.vue'

const authStore = useAuthStore()
const router = useRouter()
const { t } = useI18n()
const isDeleting = ref(false)
const deleteError = ref('')

async function handleDeleteAccount() {
  if (!await confirmDialog(t('profile.deleteConfirm'))) return
  isDeleting.value = true
  deleteError.value = ''
  try {
    await api.delete('/users/me')
    await authStore.logout()
    router.push('/')
  } catch (e) {
    deleteError.value =
      e?.response?.data?.message || e?.message || t('profile.deleteError')
    isDeleting.value = false
  }
}

const formData = ref({
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: ''
})

const isSubmitting = ref(false)
const isUploadingImage = ref(false)
const successMessage = ref('')
const errorMessage = ref('')
// The photo upload happens on the page, the form in a pop-up: each shows its own messages.
const imageSuccess = ref('')
const imageError = ref('')

/** What is saved: the header and the summary show this, not what is being typed in the pop-up. */
const profile = computed(() => ({
  firstName: authStore.user?.firstName || '',
  lastName: authStore.user?.lastName || '',
  email: authStore.user?.email || '',
  phoneNumber: authStore.user?.phoneNumber || ''
}))

function fillForm() {
  formData.value = { ...profile.value }
}
/** Opening the form starts from what is saved, with no message left from last time. */
function openForm() {
  fillForm()
  successMessage.value = ''
  errorMessage.value = ''
}

const userInitials = computed(() => {
  const f = profile.value.firstName?.[0] || ''
  const l = profile.value.lastName?.[0] || ''
  return `${f}${l}`.toUpperCase() || 'U'
})

const userRoles = computed(() => {
  return authStore.user?.roles || ['User']
})

onMounted(() => {
  // Fresh copy: whether a password is set and the payment preferences come from the server.
  void authStore.hydrateUser()
  if (authStore.user) fillForm()
})

const handleUpdateProfile = async () => {
  isSubmitting.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    const userId = authStore.user?.id
    if (!userId) throw new Error('User ID not found')

    await api.put('/users/me', {
      firstName: formData.value.firstName,
      lastName: formData.value.lastName,
      phoneNumber: formData.value.phoneNumber
    })

    // Reflect the saved values in the auth store
    const updatedUser = {
      ...authStore.user,
      firstName: formData.value.firstName,
      lastName: formData.value.lastName,
      phoneNumber: formData.value.phoneNumber
    }
    
    // Auth store might not have a direct user reassignment, use setAuth or update localStorage
    authStore.user = updatedUser
    localStorage.setItem('user', JSON.stringify(updatedUser))

    successMessage.value = 'Profile updated successfully.'
  } catch (error) {
    errorMessage.value = error.response?.data?.message || error.message || 'Failed to update profile.'
  } finally {
    isSubmitting.value = false
    setTimeout(() => {
      successMessage.value = ''
    }, 5000)
  }
}

const handleImageUpload = async (event) => {
  const file = event.target.files?.[0]
  if (!file) return
  
  // Basic validation (e.g. max 5MB)
  if (file.size > 5 * 1024 * 1024) {
    imageError.value = 'Image size should be less than 5MB.'
    return
  }

  isUploadingImage.value = true
  imageError.value = ''
  imageSuccess.value = ''

  try {
    const formData = new FormData()
    formData.append('file', file)
    
    // Call our upload endpoint
    const response = await api.post('/users/me/profile-image', formData)
    
    // Update store with new profile data
    const updatedUser = response.data
    authStore.user = {
      ...authStore.user,
      ...updatedUser,
      profileImageUrl: sanitizeProfileImageUrl(updatedUser.profileImageUrl)
    }
    localStorage.setItem('user', JSON.stringify(authStore.user))

    imageSuccess.value = 'Profile image updated successfully.'
  } catch (error) {
    imageError.value = error.response?.data?.message || 'Failed to upload profile image.'
  } finally {
    isUploadingImage.value = false
    // reset input
    event.target.value = ''
    setTimeout(() => {
      imageSuccess.value = ''
      imageError.value = ''
    }, 5000)
  }
}
</script>
