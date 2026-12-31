<template>
  <WorkspaceLayout active="messages">
    <div class="px-0 py-0 text-gray-900">
      <div class="mx-auto max-w-6xl">
        <div class="mb-4">
          <h1 class="text-2xl font-semibold">Messages</h1>
          <p class="mt-1 text-sm text-gray-500">What people ask your company: enquiries from your pages, and conversations with buyers.</p>
        </div>

        <!-- Enquiries reach every kind of company; conversations are with buyers of properties. -->
        <div v-if="canChat" class="mb-5 flex gap-2 border-b border-gray-200" role="tablist">
          <button type="button" role="tab" :aria-selected="tab === 'enquiries'" class="-mb-px border-b-2 px-3 py-2 text-sm font-semibold" :class="tab === 'enquiries' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-800'" data-testid="messages-tab-enquiries" @click="tab = 'enquiries'">
            Enquiries <span v-if="newEnquiries" class="ml-1 rounded-full bg-primary-600 px-1.5 py-0.5 text-[11px] text-white" data-testid="messages-new-count" data-no-translate>{{ newEnquiries }}</span>
          </button>
          <button type="button" role="tab" :aria-selected="tab === 'conversations'" class="-mb-px border-b-2 px-3 py-2 text-sm font-semibold" :class="tab === 'conversations' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-800'" data-testid="messages-tab-conversations" @click="openConversations">Conversations</button>
        </div>

        <EnquiryList v-if="tab === 'enquiries'" mode="received" @changed="loadNewCount" />

        <template v-else>
        <div class="mb-4 flex justify-end">
          <button
            type="button"
            class="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:border-primary-500 hover:text-primary-700"
            :disabled="loadingConversations"
            @click="loadConversations"
          >
            Refresh
          </button>
        </div>

        <p v-if="error" class="mb-4 rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-700">
          {{ error }}
        </p>

        <div class="grid min-h-[560px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl lg:grid-cols-[320px_1fr]">
          <aside class="border-b border-gray-200 lg:border-b-0 lg:border-r">
            <div class="border-b border-gray-200 px-4 py-3 text-sm font-medium text-gray-600">Conversations</div>
            <div v-if="loadingConversations" class="p-4 text-sm text-gray-500">Loading messages…</div>
            <div v-else-if="conversations.length === 0" class="p-4 text-sm text-gray-500">
              No buyer messages yet.
            </div>
            <button
              v-for="conversation in conversations"
              :key="conversation.id"
              type="button"
              class="w-full border-b border-gray-100 px-4 py-3 text-left transition hover:bg-white"
              :class="selectedConversation?.id === conversation.id ? 'bg-primary-50' : ''"
              @click="selectConversation(conversation)"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="truncate font-medium text-gray-900">{{ conversation.buyerName }}</span>
                <span class="shrink-0 text-xs text-gray-500">{{ formatDate(conversation.updatedAt) }}</span>
              </div>
              <p class="mt-1 truncate text-xs text-gray-500">{{ conversation.propertyTitle }}</p>
            </button>
          </aside>

          <section class="flex min-h-[420px] flex-col">
            <template v-if="selectedConversation">
              <header class="border-b border-gray-200 px-5 py-4">
                <p class="font-medium text-gray-900">{{ selectedConversation.buyerName }}</p>
                <p class="mt-1 text-sm text-gray-500">Regarding: {{ selectedConversation.propertyTitle }}</p>
              </header>

              <div ref="messageList" class="flex-1 space-y-3 overflow-y-auto p-5">
                <p v-if="loadingMessages" class="text-sm text-gray-500">Loading conversation…</p>
                <p v-else-if="messages.length === 0" class="text-sm text-gray-500">No messages in this conversation.</p>
                <div
                  v-for="message in messages"
                  :key="message.id"
                  class="flex"
                  :class="isMine(message) ? 'justify-end' : 'justify-start'"
                >
                  <div
                    class="max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:max-w-[70%]"
                    :class="isMine(message) ? 'bg-black text-zinc-900' : 'bg-gray-100 text-gray-900'"
                  >
                    <p class="mb-1 text-xs opacity-70">{{ message.senderName }}</p>
                    <p class="whitespace-pre-wrap">{{ message.message }}</p>
                    <p class="mt-2 text-right text-xs opacity-60">{{ formatDate(message.createdAt) }}</p>
                  </div>
                </div>
              </div>

              <form v-if="!readOnly" class="border-t border-gray-200 p-4" @submit.prevent="sendMessage">
                <div class="flex gap-3">
                  <textarea
                    v-model="draft"
                    rows="2"
                    maxlength="4000"
                    placeholder="Write a reply…"
                    class="min-h-[48px] flex-1 resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-primary-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    class="self-end rounded-lg bg-black px-4 py-2 text-sm font-medium text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
                    :disabled="sending || !draft.trim()"
                  >
                    {{ sending ? 'Sending…' : 'Send' }}
                  </button>
                </div>
              </form>
            </template>
            <div v-else class="flex flex-1 items-center justify-center p-8 text-center text-sm text-gray-500">
              Select a buyer conversation to read and reply.
            </div>
          </section>
        </div>
        </template>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup lang="ts">
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import { computed, nextTick, onMounted, ref } from 'vue'
import EnquiryList from '@/features/enquiry/components/EnquiryList.vue'
import { enquiryApi } from '@/features/enquiry/api/enquiry.api'
import { useAuthStore } from '@/features/auth'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'
import {
  propertyConversationsApi,
  type PropertyConversation,
  type PropertyConversationMessage
} from '../api/propertyConversations.api'

const authStore = useAuthStore()
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
/** Conversations are with buyers of properties, so only a real-estate account has them. */
const canChat = computed(() => authStore.hasRole('REALTOR'))
const tab = ref<'enquiries' | 'conversations'>('enquiries')
const newEnquiries = ref(0)
let conversationsLoaded = false

async function loadNewCount() {
  try {
    newEnquiries.value = await enquiryApi.receivedNewCount()
  } catch {
    newEnquiries.value = 0
  }
}

function openConversations() {
  tab.value = 'conversations'
  if (!conversationsLoaded) {
    conversationsLoaded = true
    loadConversations()
  }
}
const conversations = ref<PropertyConversation[]>([])
const selectedConversation = ref<PropertyConversation | null>(null)
const messages = ref<PropertyConversationMessage[]>([])
const loadingConversations = ref(false)
const loadingMessages = ref(false)
const sending = ref(false)
const draft = ref('')
const error = ref('')
const messageList = ref<HTMLElement | null>(null)

async function loadConversations() {
  loadingConversations.value = true
  error.value = ''
  try {
    conversations.value = await propertyConversationsApi.getConversations()
    if (selectedConversation.value) {
      const updated = conversations.value.find((item) => item.id === selectedConversation.value?.id)
      if (updated) selectedConversation.value = updated
    }
  } catch (err: any) {
    error.value = err?.response?.data?.message || err?.message || 'Unable to load conversations.'
  } finally {
    loadingConversations.value = false
  }
}

async function selectConversation(conversation: PropertyConversation) {
  selectedConversation.value = conversation
  loadingMessages.value = true
  error.value = ''
  try {
    messages.value = await propertyConversationsApi.getMessages(conversation.id)
    await scrollToLatest()
  } catch (err: any) {
    error.value = err?.response?.data?.message || err?.message || 'Unable to load messages.'
  } finally {
    loadingMessages.value = false
  }
}

async function sendMessage() {
  const message = draft.value.trim()
  if (!message || !selectedConversation.value || sending.value) return
  sending.value = true
  error.value = ''
  try {
    const sent = await propertyConversationsApi.sendMessage(selectedConversation.value.id, message)
    messages.value.push(sent)
    draft.value = ''
    await loadConversations()
    await scrollToLatest()
  } catch (err: any) {
    error.value = err?.response?.data?.message || err?.message || 'Unable to send message.'
  } finally {
    sending.value = false
  }
}

function isMine(message: PropertyConversationMessage) {
  return message.senderUserId === authStore.user?.id
}

function formatDate(value: string) {
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}

async function scrollToLatest() {
  await nextTick()
  messageList.value?.scrollTo({ top: messageList.value.scrollHeight, behavior: 'smooth' })
}

onMounted(loadNewCount)
</script>
