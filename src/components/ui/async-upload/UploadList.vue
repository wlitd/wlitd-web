<script setup lang="ts">
import type { AsyncUploadStatus, AsyncUploadTask, FileListProps } from './types'
import { useThemeVars } from 'naive-ui'
import { useI18n } from 'vue-i18n'

const { tasks, beforeRemove } = defineProps<FileListProps>()

const emit = defineEmits<{
  start: [taskId: string]
  pause: [taskId: string]
  resume: [taskId: string]
  retry: [taskId: string]
  remove: [taskId: string]
  clearCompleted: []
}>()

const { t } = useI18n()
const themeVars = useThemeVars()

const showModal = ref<boolean>(false)
/** 正在执行删除前置操作的任务 ID 集合 */
const removingTaskIds = reactive<Set<string>>(new Set())

/** 未完成任务数（浮动按钮角标） */
const activeCount = computed<number>(() => tasks.filter(task => task.status !== 'completed').length)
/** 是否存在已完成任务 */
const hasCompleted = computed<boolean>(() => tasks.some(task => task.status === 'completed'))

/** 常见文件扩展名 → vscode-icons 图标映射 */
const EXT_ICON_MAP: Record<string, string> = {
  pdf: 'i-vscode-icons:file-type-pdf2',
  doc: 'i-vscode-icons:file-type-word',
  docx: 'i-vscode-icons:file-type-word',
  xls: 'i-vscode-icons:file-type-excel',
  xlsx: 'i-vscode-icons:file-type-excel',
  csv: 'i-vscode-icons:file-type-excel',
  ppt: 'i-vscode-icons:file-type-powerpoint',
  pptx: 'i-vscode-icons:file-type-powerpoint',
  jpg: 'i-vscode-icons:file-type-image',
  jpeg: 'i-vscode-icons:file-type-image',
  png: 'i-vscode-icons:file-type-image',
  gif: 'i-vscode-icons:file-type-image',
  svg: 'i-vscode-icons:file-type-svg',
  webp: 'i-vscode-icons:file-type-image',
  bmp: 'i-vscode-icons:file-type-image',
  ico: 'i-vscode-icons:file-type-image',
  mp4: 'i-vscode-icons:file-type-video',
  avi: 'i-vscode-icons:file-type-video',
  mov: 'i-vscode-icons:file-type-video',
  mkv: 'i-vscode-icons:file-type-video',
  wmv: 'i-vscode-icons:file-type-video',
  flv: 'i-vscode-icons:file-type-video',
  webm: 'i-vscode-icons:file-type-video',
  mp3: 'i-vscode-icons:file-type-audio',
  wav: 'i-vscode-icons:file-type-audio',
  flac: 'i-vscode-icons:file-type-audio',
  aac: 'i-vscode-icons:file-type-audio',
  ogg: 'i-vscode-icons:file-type-audio',
  wma: 'i-vscode-icons:file-type-audio',
  zip: 'i-vscode-icons:file-type-zip',
  rar: 'i-vscode-icons:file-type-zip',
  '7z': 'i-vscode-icons:file-type-zip',
  tar: 'i-vscode-icons:file-type-zip',
  gz: 'i-vscode-icons:file-type-zip',
  bz2: 'i-vscode-icons:file-type-zip',
  js: 'i-vscode-icons:file-type-js',
  mjs: 'i-vscode-icons:file-type-js',
  cjs: 'i-vscode-icons:file-type-js',
  jsx: 'i-vscode-icons:file-type-js',
  ts: 'i-vscode-icons:file-type-typescript',
  tsx: 'i-vscode-icons:file-type-typescript',
  vue: 'i-vscode-icons:file-type-vue',
  html: 'i-vscode-icons:file-type-html',
  htm: 'i-vscode-icons:file-type-html',
  css: 'i-vscode-icons:file-type-css',
  scss: 'i-vscode-icons:file-type-scss',
  less: 'i-vscode-icons:file-type-less',
  json: 'i-vscode-icons:file-type-json',
  md: 'i-vscode-icons:file-type-markdown',
  txt: 'i-vscode-icons:file-type-text',
  log: 'i-vscode-icons:file-type-log',
  xml: 'i-vscode-icons:file-type-xml',
  yml: 'i-vscode-icons:file-type-yaml',
  yaml: 'i-vscode-icons:file-type-yaml',
  toml: 'i-vscode-icons:file-type-toml',
  ini: 'i-vscode-icons:file-type-config',
  conf: 'i-vscode-icons:file-type-config',
  py: 'i-vscode-icons:file-type-python',
  java: 'i-vscode-icons:file-type-java',
  class: 'i-vscode-icons:file-type-java',
  c: 'i-vscode-icons:file-type-c',
  h: 'i-vscode-icons:file-type-cheader',
  cpp: 'i-vscode-icons:file-type-cpp',
  'c++': 'i-vscode-icons:file-type-cpp',
  hpp: 'i-vscode-icons:file-type-cpp',
  cs: 'i-vscode-icons:file-type-csharp',
  go: 'i-vscode-icons:file-type-go',
  rs: 'i-vscode-icons:file-type-rust',
  rb: 'i-vscode-icons:file-type-ruby',
  php: 'i-vscode-icons:file-type-php',
  swift: 'i-vscode-icons:file-type-swift',
  kt: 'i-vscode-icons:file-type-kotlin',
  sql: 'i-vscode-icons:file-type-sql',
  sh: 'i-vscode-icons:file-type-shell',
  bat: 'i-vscode-icons:file-type-bat',
  ps1: 'i-vscode-icons:file-type-powershell',
  exe: 'i-vscode-icons:file-type-binary',
  dll: 'i-vscode-icons:file-type-binary',
  iso: 'i-vscode-icons:file-type-binary',
  apk: 'i-vscode-icons:file-type-binary',
  app: 'i-vscode-icons:file-type-binary',
  '': 'i-vscode-icons:default-file'
}

/**
 * 获取文件扩展名对应的图标类名
 * @param ext 文件扩展名
 */
function fileIcon(ext: string): string {
  return EXT_ICON_MAP[ext.toLowerCase()] ?? 'i-vscode-icons:default-file'
}

/**
 * 计算任务已上传的字节数
 * @param task 上传任务
 */
function uploadedSize(task: AsyncUploadTask): number {
  return task.chunks
    .filter(chunk => chunk.status === 'completed')
    .reduce((sum, chunk) => sum + (chunk.end - chunk.start), 0)
}

/** 任务状态对应的 NTag 类型 */
function tagType(status: AsyncUploadStatus): 'default' | 'info' | 'success' | 'warning' | 'error' {
  if (status === 'uploading')
    return 'info'
  if (status === 'paused')
    return 'warning'
  if (status === 'completed')
    return 'success'
  if (status === 'failed')
    return 'error'
  return 'default'
}

/** 任务状态文案 */
function statusText(status: AsyncUploadStatus): string {
  const statusKey: Record<AsyncUploadStatus, string> = {
    pending: 'statusPending',
    uploading: 'statusUploading',
    paused: 'statusPaused',
    completed: 'statusCompleted',
    failed: 'statusFailed'
  }
  return t(statusKey[status])
}

/** 是否需要显示进度条（仅上传中和暂停时显示） */
function showProgress(status: AsyncUploadStatus): boolean {
  return status === 'uploading' || status === 'paused'
}

/**
 * 删除任务：先执行自定义删除前操作，返回 true 才允许删除
 * @param task 上传任务
 */
async function handleRemove(task: AsyncUploadTask): Promise<void> {
  if (!beforeRemove || await beforeRemove(task)) {
    emit('remove', task.id)
  }
}
</script>

<template>
  <!-- 浮动按钮 -->
  <NFloatButton
    v-if="tasks.length" type="primary" shape="circle" size="large" :bottom="32" :right="32"
    @click="showModal = !showModal"
  >
    <NBadge :value="activeCount" :offset="[6, -8]">
      <div class="i-lucide:cloud-upload" />
    </NBadge>
  </NFloatButton>

  <NModal
    v-model:show="showModal" preset="card" :title="t('uploadList')" :bordered="false"
    :segmented="{ content: true }" style="width: 600px; max-width: calc(100vw - 32px)"
    header-style="padding: 16px 20px;" content-style="padding: 12px;"
  >
    <template #header-extra>
      <RippleButton v-if="hasCompleted" text type="success" @click="emit('clearCompleted')">
        <template #icon>
          <div class="i-lucide:list-checks" />
        </template>
        {{ t('clearCompleted') }}
      </RippleButton>
    </template>

    <NScrollbar v-if="tasks.length" style="max-height: 360px">
      <div class="flex flex-col gap-3 pr-2">
        <div
          v-for="task in tasks" :key="task.id"
          class="relative overflow-hidden rounded-xl bg-[var(--background-color)] transition-all duration-200" :class="{
            'bg-[var(--wlitd-light-warning-color)]': task.status === 'paused',
            'bg-[var(--wlitd-light-error-color)]': task.status === 'failed',
            'bg-[var(--wlitd-light-success-color)]': task.status === 'completed',
          }" :style="{
            '--background-color': themeVars.tabColor,
          }"
        >
          <div class="flex items-center gap-2 px-2 py-3">
            <!-- 文件类型图标（带背景） -->
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-2xl" :style="{
                backgroundColor: task.status === 'failed'
                  ? `${themeVars.errorColor}15`
                  : `${themeVars.primaryColor}12`,
              }"
            >
              <div :class="fileIcon(task.ext)" />
            </div>

            <!-- 文件信息 -->
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="truncate text-base font-semibold leading-tight" :style="{ color: themeVars.textColor1 }">
                  {{ task.fileName }}
                </span>
                <NTag size="small" :bordered="false" :type="tagType(task.status)" round class="shrink-0">
                  {{ statusText(task.status) }}
                </NTag>
              </div>

              <div class="mt-1 flex items-center gap-2 text-xs opacity-50" :style="{ color: themeVars.textColor3 }">
                <template v-if="task.status === 'uploading' || task.status === 'paused'">
                  <span>{{ formatFileSize(uploadedSize(task)) }}</span>
                  <span>/</span>
                  <span>{{ formatFileSize(task.fileSize) }}</span>
                </template>
                <template v-else>
                  <span>{{ formatFileSize(task.fileSize) }}</span>
                </template>
              </div>

              <!-- 失败原因 -->
              <div
                v-if="task.error" class="mt-1 flex items-center gap-2 text-xs"
                :style="{ color: themeVars.errorColor }"
              >
                <div class="i-lucide:alert-circle shrink-0" />
                <span class="truncate">{{ task.error }}</span>
              </div>
            </div>

            <!-- 操作按钮 -->
            <div class="flex shrink-0 items-center gap-2">
              <NTooltip v-if="task.status === 'pending'">
                <template #trigger>
                  <RippleButton quaternary @click="emit('start', task.id)">
                    <template #icon>
                      <div class="i-lucide:play" />
                    </template>
                  </RippleButton>
                </template>
                {{ t('start') }}
              </NTooltip>

              <NTooltip v-if="task.status === 'uploading'">
                <template #trigger>
                  <RippleButton quaternary @click="emit('pause', task.id)">
                    <template #icon>
                      <div class="i-lucide:pause" />
                    </template>
                  </RippleButton>
                </template>
                {{ t('pause') }}
              </NTooltip>

              <NTooltip v-if="task.status === 'paused'">
                <template #trigger>
                  <RippleButton quaternary @click="emit('resume', task.id)">
                    <template #icon>
                      <div class="i-lucide:play" />
                    </template>
                  </RippleButton>
                </template>
                {{ t('resume') }}
              </NTooltip>

              <NTooltip v-if="task.status === 'failed'">
                <template #trigger>
                  <RippleButton quaternary type="warning" @click="emit('retry', task.id)">
                    <template #icon>
                      <div class="i-lucide:rotate-ccw" />
                    </template>
                  </RippleButton>
                </template>
                {{ t('retry') }}
              </NTooltip>

              <NTooltip v-if="task.status !== 'uploading'">
                <template #trigger>
                  <RippleButton quaternary :loading="removingTaskIds.has(task.id)" @click="handleRemove(task)">
                    <template #icon>
                      <div class="i-lucide:trash-2" :style="{ color: themeVars.errorColor }" />
                    </template>
                  </RippleButton>
                </template>
                {{ t('remove') }}
              </NTooltip>
            </div>
          </div>

          <!-- 底部 Loading Bar 风格进度条 -->
          <div
            v-if="showProgress(task.status)" class="absolute inset-x-0 bottom-0 h-3px overflow-hidden" :style="{
              backgroundColor: `${themeVars.hoverColor}`,
              opacity: task.status === 'paused' ? 0.5 : 1,
            }"
          >
            <div
              class="loading-bar-fill h-full rounded-full" :style="{
                width: `${task.progress}%`,
                backgroundColor: themeVars.primaryColor,
              }"
            />
          </div>
        </div>
      </div>
    </NScrollbar>

    <NEmpty v-else :description="t('noTasks')" class="py-8" />
  </NModal>
</template>

<style scoped>
/* Loading Bar 流动光效动画 */
.loading-bar-fill {
  position: relative;
  transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
</style>

<i18n lang="json">
{
  "zh": {
    "uploadList": "上传列表",
    "clearCompleted": "清除已完成",
    "noTasks": "暂无上传任务",
    "statusPending": "等待中...",
    "statusUploading": "上传中...",
    "statusPaused": "已暂停",
    "statusCompleted": "已完成",
    "statusFailed": "失败",
    "start": "开始",
    "pause": "暂停",
    "resume": "继续",
    "retry": "重试",
    "remove": "删除"
  },
  "en": {
    "uploadList": "Upload List",
    "clearCompleted": "Clear completed",
    "noTasks": "No upload tasks",
    "statusPending": "Pending...",
    "statusUploading": "Uploading...",
    "statusPaused": "Paused",
    "statusCompleted": "Completed",
    "statusFailed": "Failed",
    "start": "Start",
    "pause": "Pause",
    "resume": "Resume",
    "retry": "Retry",
    "remove": "Remove"
  }
}
</i18n>
