<script setup lang="tsx">
import type { DropdownOption } from 'naive-ui'
import { useThemeVars } from 'naive-ui'
import { useI18n } from 'vue-i18n'
import Avatar from '/src/assets/images/avatar.jpg'

const { t } = useI18n()

const themeVars = useThemeVars()

const { currentLocaleKey } = storeToRefs(useLocaleStore())
const { setLocaleKey } = useLocaleStore()

const { currentLayout } = storeToRefs(useLayoutStore())
const { setLayout } = useLayoutStore()

const showModal = ref<boolean>(false)

function onSelectLayout(name: LayoutName): void {
  if (currentLayout.value !== name) {
    setLayout(name)
  }
}

const opts = computed<DropdownOption[]>(() => ([
  {
    key: 'header',
    type: 'render',
    render: () => (
      <div class="flex items-center gap-2 px-2 py-3">
        <NAvatar round={true} size={40} src={Avatar} />
        <div class="flex flex-col shrink-0" style={{ color: themeVars.value.textColorBase }}>
          <span class="text-sm">Wlitd</span>
          <span class="text-xs opacity-70">{t('aphorism')}</span>
        </div>
      </div>
    )
  },
  {
    key: 'header-divider',
    type: 'divider'
  },
  {
    label: t('profile'),
    key: 'profile',
    icon: () => h('div', { class: 'i-lucide:circle-user' })
  },
  {
    key: 'theme-divider',
    type: 'divider'
  },
  {
    key: 'locale',
    label: t('languageSetting'),
    icon: () => h('div', { class: 'i-lucide:languages' }),
    children: [
      {
        key: 'zh',
        type: 'render',
        render: () => (
          <div class="px-1">
            <div class={`rounded w-24 h-34px flex items-center cursor-pointer px-2 justify-between gap-2 ${currentLocaleKey.value === 'zh' ? 'bg-[var(--primary-color)]' : 'hover:bg-[var(--itd-hover)]'}`}>
              <div class="i-flag:cn-4x3" />
              <div>简体中文</div>
            </div>
          </div>
        ),
        props: {
          onClick: () => {
            if (currentLocaleKey.value !== 'zh')
              setLocaleKey('zh')
          }
        }
      },
      {
        key: 'en',
        type: 'render',
        render: () => (
          <div class="px-1">
            <div class={`rounded w-24 h-34px flex items-center cursor-pointer px-2 justify-between gap-2 ${currentLocaleKey.value === 'en' ? 'bg-[var(--primary-color)]' : 'hover:bg-[var(--itd-hover)]'}`}>
              <div class="i-flag:us-4x3" />
              <div>English</div>
            </div>
          </div>
        ),
        props: {
          onClick: () => {
            if (currentLocaleKey.value !== 'en')
              setLocaleKey('en')
          }
        }
      }
    ]
  },
  {
    key: 'theme',
    type: 'render',
    render: () => (
      <div class="rounded h-34px flex items-center cursor-pointer px-2 justify-between gap-2 hover:bg-[var(--itd-hover)]">
        <div class="flex items-center gap-11px pl-3px">
          <div class="i-mdi:theme-light-dark size-14px" />
          <div>{t('theme')}</div>
        </div>
        <ThemeIcon />
      </div>
    )
  },
  {
    key: 'themeColor',
    type: 'render',
    render: () => (
      <div class="rounded h-34px flex items-center cursor-pointer px-2 justify-between gap-2 hover:bg-[var(--itd-hover)]">
        <div class="flex items-center gap-11px pl-3px">
          <div class="i-mdi:format-color size-14px" />
          <div>{t('themeColor')}</div>
        </div>
        <ColorPicker />
      </div>
    )
  },
  {
    key: 'layout',
    label: t('layout'),
    icon: () => h('div', { class: 'i-mdi:page-layout-body' }),
    props: {
      onClick: () => {
        showModal.value = true
      }
    }
  },
  {
    key: 'contact-divider',
    type: 'divider'
  },
  {
    label: t('github'),
    key: 'github',
    icon: () => h('div', { class: 'i-line-md:github-loop' }),
    props: {
      onClick: () => {
        window.open('https://github.com/wlitd/wlitd-web', '_blank')
      }
    }
  },
  {
    key: 'logout-divider',
    type: 'divider'
  },
  {
    label: () => h('span', { style: { color: themeVars.value.errorColor } }, t('logout')),
    key: 'logout',
    icon: () => h('div', { class: 'i-lucide:log-out', style: { color: themeVars.value.errorColor } })
  }
]))

const router = useRouter()
function handleSelect(key: string) {
  if (key === 'logout') {
    const d = dialog.warning({
      title: t('dialog.title'),
      content: t('dialog.content'),
      positiveText: t('dialog.positiveText'),
      negativeText: t('dialog.negativeText'),
      onPositiveClick: async () => {
        d.loading = true

        await new Promise(resolve => setTimeout(resolve, 1000))

        d.destroy()
        router.replace('/login')
      }
    })
  } else if (key === 'profile') {
    router.push('/profile')
  }
}
</script>

<template>
  <NDropdown
    placement="bottom-end" :options="opts" :style="{
      'width': '276px',
      '--itd-hover': themeVars.hoverColor,
      'color': themeVars.textColor2,
      'border-radius': '12px',
    }" @select="handleSelect"
  >
    <NAvatar class="cursor-pointer" round :size="36" :src="Avatar" />
  </NDropdown>

  <NModal
    v-model:show="showModal" :auto-focus="false" transform-origin="center" preset="card" :title="t('layout')"
    :bordered="true" :segmented="{ content: true }"
    :style="{ 'width': '520px', '--hover-color': themeVars.hoverColor }"
  >
    <div class="grid grid-cols-2 gap-4">
      <!-- Default layout -->
      <div
        class="flex flex-col gap-2 p-3 rounded-xl border-solid b-transparent transition-all-300 cursor-pointer"
        :class="currentLayout === 'Default'
          ? 'b-[var(--primary-color)]! bg-[color-mix(in_srgb,var(--primary-color)_8%,transparent)]'
          : 'hover:b-[var(--primary-color)] hover:bg-[--hover-color]'" @click="onSelectLayout('Default')"
      >
        <div class="flex gap-1 h-16 w-full p-1 overflow-hidden pointer-events-none">
          <div class="shrink-0 w-6">
            <NSkeleton height="100%" width="100%" :sharp="false" />
          </div>
          <div class="flex flex-col gap-1 flex-1 min-w-0">
            <div class="shrink-0 h-2">
              <NSkeleton height="100%" width="100%" :sharp="false" />
            </div>
            <div class="flex-1 min-h-0">
              <NSkeleton height="100%" width="100%" :sharp="false" />
            </div>
          </div>
        </div>
        <div class="flex-center gap-1 text-13px font-500">
          <span>{{ t('defaultLayout') }}</span>
          <div v-if="currentLayout === 'Default'" class="i-mdi:check-circle text-[var(--primary-color)]" />
        </div>
      </div>

      <!-- Simple layout -->
      <div
        class="flex flex-col gap-2 p-3 rounded-xl border-solid b-transparent transition-all-300 cursor-pointer"
        :class="currentLayout === 'Simple'
          ? 'b-[var(--primary-color)]! bg-[color-mix(in_srgb,var(--primary-color)_8%,transparent)]'
          : 'hover:b-[var(--primary-color)] hover:bg-[--hover-color]'" @click="onSelectLayout('Simple')"
      >
        <div class="flex flex-col gap-1 h-16 w-full p-1 overflow-hidden pointer-events-none">
          <div class="shrink-0 h-2">
            <NSkeleton height="100%" width="100%" :sharp="false" />
          </div>
          <div class="flex-1 min-h-0">
            <NSkeleton height="100%" width="100%" :sharp="false" />
          </div>
        </div>
        <div class="flex-center gap-1 text-13px font-500">
          <span>{{ t('simpleLayout') }}</span>
          <div v-if="currentLayout === 'Simple'" class="i-mdi:check-circle text-[var(--primary-color)]" />
        </div>
      </div>
    </div>
  </NModal>
</template>

<i18n lang="json">
{
  "zh": {
    "profile": "个人资料",
    "languageSetting": "语言设置",
    "theme": "主题外观",
    "themeColor": "主题色",
    "layout": "布局设置",
    "defaultLayout": "默认",
    "simpleLayout": "简约",
    "github": "GitHub",
    "logout": "退出登录",
    "aphorism": "何必低到尘埃里！",
    "dialog": {
      "title": "警告",
      "content": "确定要退出登录吗？",
      "positiveText": "确定",
      "negativeText": "取消"
    }
  },
  "en": {
    "profile": "Profile",
    "languageSetting": "Language Setting",
    "theme": "Theme",
    "themeColor": "Theme Color",
    "layout": "Layout Setting",
    "logout": "Logout",
    "defaultLayout": "Default",
    "github": "GitHub",
    "simpleLayout": "Simple",
    "aphorism": "Why low in the dust!",
    "dialog": {
      "title": "Warning",
      "content": "Are you sure you want to logout?",
      "positiveText": "Confirm",
      "negativeText": "Cancel"
    }
  }
}
</i18n>
