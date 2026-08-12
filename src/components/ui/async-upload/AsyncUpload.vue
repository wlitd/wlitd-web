<script setup lang="ts">
import type { AsyncUploadCtx, AsyncUploadProps } from './types'
import { useI18n } from 'vue-i18n'
import { useAsyncUpload } from './useAsyncUpload'

const {
  insId,
  dragger = true,
  maxFileSize = 1024 * 1024 * 1024,
  chunkSize = 5 * 1024 * 1024,
  concurrentChunks = 3,
  maxRetries = 3,
  disabled = false,
  height = '200px',
  initFn,
  uploadChunkFn,
  mergeChunksFn
} = defineProps<AsyncUploadProps>()

const emit = defineEmits<{
  /** 单个文件上传完成时触发，附带上传上下文 */
  fileComplete: [asyncUploadCtx?: AsyncUploadCtx]
}>()

const store = useAsyncUploadStore()
/** 当前实例的上传任务列表 */
const tasks = computed(() => store.getTasksByIns(insId))

const { t } = useI18n()

const { addFile, startUpload, pauseTask, resumeTask, retryTask } = useAsyncUpload(
  t,
  {
    concurrentChunks,
    maxRetries,
    onFileComplete(taskId) {
      const task = store.getTask(taskId)
      if (task) {
        emit('fileComplete', task.asyncUploadCtx)
      }
    }
  },
  initFn,
  uploadChunkFn,
  mergeChunksFn
)

/**
 * 添加文件并自动开始上传
 * @param files 文件列表
 * @returns 任务 ID 列表
 */
async function uploadFiles(files: File[]): Promise<string[]> {
  const taskIds: string[] = []
  for (const file of files) {
    const taskId = await addFile(insId, file, chunkSize)
    taskIds.push(taskId)
    startUpload(taskId)
  }
  return taskIds
}

/**
 * 删除任务
 * @param taskId 任务 ID
 */
function removeTask(taskId: string): void {
  store.removeTask(taskId)
}

/**
 * 清除当前实例中已完成的任务
 */
function clearCompleted(): void {
  store.clearCompleted(insId)
}

function handleSelect(files: File[]): void {
  uploadFiles(files)
}

defineExpose({
  uploadFiles,
  removeTask,
  clearCompleted
})
</script>

<template>
  <div :class="dragger ? 'w-full' : 'inline-block'">
    <UploadZone
      :dragger="dragger" :disabled="disabled" :accept="accept" :max-file-size="maxFileSize" :height="height"
      @select="handleSelect"
    >
      <slot />
    </UploadZone>

    <UploadList
      :tasks="tasks"
      :before-remove="beforeRemove"
      @start="startUpload"
      @pause="pauseTask"
      @resume="resumeTask"
      @retry="retryTask"
      @remove="removeTask"
      @clear-completed="clearCompleted"
    />
  </div>
</template>

<i18n lang="json">
{
  "zh": {
    "uploadFailed": "上传失败！",
    "chunkUploadFailed": "分片 {index} 上传失败"
  },
  "en": {
    "uploadFailed": "Upload failed!",
    "chunkUploadFailed": "Chunk {index} upload failed"
  }
}
</i18n>
