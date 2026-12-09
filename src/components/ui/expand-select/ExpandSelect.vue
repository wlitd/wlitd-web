<script setup lang="ts">
import type { ExpandSelectProps } from './types'

const { placeholder } = defineProps<ExpandSelectProps>()

const emit = defineEmits<{
  addOpt: [opt: string]
}>()

const newOpt = ref<string>('')

function addOpt(): void {
  if (newOpt.value) {
    emit('addOpt', newOpt.value)
    newOpt.value = ''
  }
}
</script>

<template>
  <FloatSelect :placeholder="placeholder">
    <template #action>
      <div class="flex justify-between items-center gap-2">
        <NInput v-model:value="newOpt" placeholder="Please Enter" clearable @keyup.enter="addOpt" />
        <RippleButton @click="addOpt">
          <template #icon>
            <div class="i-lucide:plus" />
          </template>
          <span>Add Option</span>
        </RippleButton>
      </div>
    </template>
  </FloatSelect>
</template>
