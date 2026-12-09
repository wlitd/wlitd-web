<script setup lang="ts">
import type { SelectOption } from 'naive-ui'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const opts: SelectOption[] = reactive([
  {
    label: 'Everybody\'s Got Something to Hide Except Me and My Monkey',
    value: 'song0',
    disabled: true
  },
  {
    label: 'Drive My Car',
    value: 'song1'
  },
  {
    label: 'Norwegian Wood',
    value: 'song2'
  }
])

const basicVal = ref<string>('')

function addOpt(opt: string): void {
  opts.push({ label: opt, value: opt })
}

const basicCode = ref<string>(`
<template>
  <ExpandSelect v-model:value="basicVal" placeholder="Please Select" :options="opts" @add-opt="addOpt" />
</template>

<script setup lang="ts">
const opts: SelectOption[] = reactive([
  {
    label: 'Everybody\'s Got Something to Hide Except Me and My Monkey',
    value: 'song0',
    disabled: true
  },
  {
    label: 'Drive My Car',
    value: 'song1'
  },
  {
    label: 'Norwegian Wood',
    value: 'song2'
  }
])

const basicVal = ref<string>('')

function addOpt(opt: string): void {
  opts.push({ label: opt, value: opt })
}
<\/script>
`)
</script>

<template>
  <CommonPage>
    <template #header-extra>
      <NText italic>{{ t('description') }}</NText>
    </template>

    <ComponentDemos>
      <ComponentDemo :title="t('basic')" :code="basicCode">
        <ExpandSelect v-model:value="basicVal" placeholder="Please Select" :options="opts" @add-opt="addOpt" />
      </ComponentDemo>
    </ComponentDemos>
  </CommonPage>
</template>

<i18n lang="json">
{
  "zh": {
    "description": "动态拓展选项",
    "basic": "基础"
  },
  "en": {
    "description": "Dynamic Option Expansion",
    "basic": "Basic"
  }
}
</i18n>
