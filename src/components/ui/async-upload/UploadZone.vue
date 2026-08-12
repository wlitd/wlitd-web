<script setup lang="ts">
import type { UploadZoneProps } from './types'
import { useThemeVars } from 'naive-ui'
import { useI18n } from 'vue-i18n'

const { dragger, accept, maxFileSize, disabled, height } = defineProps<UploadZoneProps>()

const emit = defineEmits<{
  select: [files: File[]]
}>()

const { t } = useI18n()

const themeVars = useThemeVars()

const isDragging = ref<boolean>(false)

const inputRef = ref<HTMLInputElement>()
/**
 * 打开文件选择器
 */
function openFilePicker(): void {
  inputRef.value?.click()
}
/**
 * 处理文件选择
 * @param e 事件对象
 */
function onInputChange(e: Event): void {
  const target = e.target as HTMLInputElement
  const files = Array.from(target.files ?? [])
  // 重置输入框，允许重复选择同一文件
  target.value = ''

  if (!files.length)
    return

  const validFiles = files.filter(validateFile)
  if (validFiles.length)
    emit('select', validFiles)
}

/**
 * 拖拽进入
 * @param e 事件对象
 */
function onDragOver(e: DragEvent): void {
  // 阻止浏览器默认打开文件行为
  e.preventDefault()
  if (disabled)
    return

  e.stopPropagation()
  isDragging.value = true
}

/**
 * 拖拽离开
 * @param e 事件对象
 */

function onDragLeave(e: DragEvent): void {
  if (disabled)
    return

  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const isOutside = (
    e.clientX < rect.left
    || e.clientX >= rect.right
    || e.clientY < rect.top
    || e.clientY >= rect.bottom
  )

  if (isOutside) {
    isDragging.value = false
  }
}

/**
 * 校验文件大小和类型
 * @param file 文件
 */
function validateFile(file: File): boolean {
  if (file.size > maxFileSize) {
    notification.error({
      content: t('uploadFailed'),
      meta: t('fileSizeExceeded', { name: file.name, size: formatFileSize(maxFileSize) })
    })
    return false
  }

  if (!accept)
    return true

  const acceptList = accept
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)

  // 如果没有有效规则，默认接受所有
  if (acceptList.length === 0)
    return true

  const mimeType = file.type.toLowerCase()
  const extension = `.${file.name.split('.').pop()!}`.toLowerCase()

  for (const rule of acceptList) {
    if (rule.startsWith('.')) {
      // 扩展名匹配（不区分大小写）
      if (extension === rule.toLowerCase()) {
        return true
      }
    } else if (rule.endsWith('/*')) {
      // MIME 通配符，如 image/*
      const [type] = rule.split('/')
      if (mimeType.startsWith(`${type}/`)) {
        return true
      }
    } else {
      // 精确 MIME 类型匹配
      if (mimeType === rule.toLowerCase()) {
        return true
      }
    }
  }

  notification.error({
    content: t('uploadFailed'),
    meta: t('fileTypeNotSupported', { name: file.name, accept })
  })
  return false
}

/**
 * 处理文件拖拽
 * @param e 事件对象
 */
async function onDrop(e: DragEvent): Promise<void> {
  if (disabled)
    return

  e.preventDefault()
  isDragging.value = false

  const dataTransfer = e.dataTransfer
  if (!dataTransfer)
    return

  try {
    let allFiles: File[]
    const items = Array.from(dataTransfer.items)
    // 支持文件夹拖拽：优先使用 FileSystem API 遍历目录
    if (items.length && items.some(item => item.webkitGetAsEntry)) {
      const entries = items
        .map(item => item.webkitGetAsEntry())
        .filter(Boolean) as FileSystemEntry[]

      const results = await Promise.all(entries.map(traverseFileTree))
      allFiles = results.flat()
    } else {
      // 浏览器不支持 FileSystem API 时回退到文件列表
      allFiles = Array.from(dataTransfer.files)
    }

    // 统一校验与过滤
    const validFiles: File[] = []
    for (const file of allFiles) {
      if (validateFile(file)) {
        validFiles.push(file)
      }
    }

    if (validFiles.length) {
      emit('select', validFiles)
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : t('uploadFailed')
    notification.error({ content: t('uploadFailed'), meta: msg })
  }
}

/**
 * 遍历文件树
 * @param entry 文件条目
 */
async function traverseFileTree(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => {
      (entry as FileSystemFileEntry).file(resolve, reject)
    })
    return [file]
  }

  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader()
    const entries = await readDirectoryContents(reader)

    const results = await Promise.all(entries.map(traverseFileTree))
    return results.flat()
  }

  return []
}

/**
 * 读取目录内容
 * @param reader 目录阅读器
 */
function readDirectoryContents(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  return new Promise((resolve, reject) => {
    const allEntries: FileSystemEntry[] = []
    const readBatch = () => {
      reader.readEntries((entries) => {
        if (entries.length === 0) {
          resolve(allEntries)
        } else {
          allEntries.push(...entries)
          readBatch()
        }
      }, reject)
    }
    readBatch()
  })
}
</script>

<template>
  <div
    v-if="dragger"
    class="flex-center flex-col w-full cursor-pointer gap-3 transition-all duration-200 rounded-xl border-2 border-dashed hover:border-[var(--primary-color)]"
    :class="[{ 'cursor-not-allowed': disabled }, isDragging ? 'border-[var(--primary-color)]' : 'border-[var(--border-color)]']"
    :style="{
      '--border-color': themeVars.borderColor,
      height,
    }" @click="openFilePicker" @drop="onDrop" @dragover="onDragOver" @dragleave="onDragLeave"
  >
    <div class="i-lucide-upload text-5xl" :style="{ color: themeVars.primaryColor }" />
    <div class="text-base" :style="{ color: themeVars.textColor1 }">
      {{ t('desc') }}
    </div>
  </div>

  <div v-else class="inline-block" @click="openFilePicker">
    <slot>
      <RippleButton :disabled="disabled">
        <template #icon>
          <div class="i-lucide-upload" />
        </template>
        {{ t('upload') }}
      </RippleButton>
    </slot>
  </div>

  <input ref="inputRef" type="file" class="hidden" :accept="accept" @change="onInputChange">
</template>

<i18n lang="json">
{
  "zh": {
    "upload": "点击上传",
    "desc": "点击或拖拽文件到此处上传",
    "uploadFailed": "上传失败",
    "fileSizeExceeded": "文件【{name}】大小超出限制，已跳过！！！",
    "fileTypeNotSupported": "文件【{name}】类型不支持，已跳过！！！"
  },
  "en": {
    "upload": "Click to upload",
    "desc": "Click or drag files to this area to upload",
    "uploadFailed": "Upload failed",
    "fileSizeExceeded": "File 【{name}】size exceeds limit, skipped!!!",
    "fileTypeNotSupported": "File 【{name}】type is not supported, skipped!!!"
  }
}
</i18n>
