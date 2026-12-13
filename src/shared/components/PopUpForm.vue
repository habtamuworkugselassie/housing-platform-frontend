<template>
  <!-- A form that used to sit in the page: the page keeps a button (and whatever summary the
       caller gives), the form itself opens in the shared pop-up. See docs/BOUNDARIES.md, rule 4. -->
  <slot name="trigger" :open="open">
    <button type="button" :class="buttonClass" :disabled="disabled" :data-testid="`${testid}-open`" @click="open">
      <slot name="label">{{ label }}</slot>
    </button>
  </slot>
  <PopUp v-if="shown" :title="title" :size="size" :tone="tone" :top="top" :closeable="closeable" :close-label="$t('common.close')" :testid="`${testid}-popup`" @close="close">
    <slot :close="close" />
  </PopUp>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import PopUp from './PopUp.vue'

withDefaults(
  defineProps<{
    /** Text of the button that opens the form (or use the #label or #trigger slot). */
    label?: string
    title?: string
    /** Prefix of the test ids: `{testid}-open` on the button, `{testid}-popup` on the pop-up. */
    testid?: string
    buttonClass?: string
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
    tone?: 'admin' | 'plain'
    /** Above another pop-up: a form opened from inside one. */
    top?: boolean
    disabled?: boolean
    /** False while saving, so a stray tap cannot drop the form half way. */
    closeable?: boolean
  }>(),
  { label: '', title: '', testid: 'form', buttonClass: 'btn btn-outline btn-sm', size: 'lg', tone: 'plain', top: false, disabled: false, closeable: true }
)
const emit = defineEmits<{ open: []; close: [] }>()

const shown = ref(false)
function open() {
  shown.value = true
  emit('open')
}
function close() {
  shown.value = false
  emit('close')
}
defineExpose({ open, close })
</script>
