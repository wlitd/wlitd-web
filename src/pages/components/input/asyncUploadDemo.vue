<script setup lang="ts">
import type { AsyncUploadTask } from '@/components/ui/async-upload/types'
import { useI18n } from 'vue-i18n'
import { mockInitUpload, mockMergeChunks, mockUploadChunk } from '@/api/asyncUploadApi'

const { t } = useI18n()

const initCode = `
initFn: (fileMd5: string) => Promise<AsyncUploadInitRes>

// The concrete back-end interface return type must inherit the type
export interface AsyncUploadInitRes {
  /** file ID */
  fileId: string
  /** Is the upload completed */
  isCompleted: boolean
  /** List of uploaded chunks */
  uploadedChunks: number[]
}
`

const uploadChunkCode = `
uploadChunkFn: (index: number, chunk: Blob, fileMd5: string) => Promise<AsyncUploadChunkRes>

// The concrete back-end interface return type must inherit the type
export interface AsyncUploadChunkRes {
  /** chunk index */
  index: number
  /** whether the upload is successful */
  success: boolean
}
`

const mergeChunksCode = `
mergeChunksFn: (fileMd5: string, totalChunks: number) => Promise<AsyncUploadMergeRes>

// The concrete back-end interface return type must inherit the type
export interface AsyncUploadMergeRes {
  /** file ID */
  fileId: string
}
`

const otherParamsCode = `
export interface AsyncUploadOptions {
  /** is dragger */
  dragger?: boolean
  /** file format limit, same as native input accept, e.g. '.png,image/*' */
  accept?: string
  /** single file maximum size (bytes) */
  maxFileSize?: number
  /** chunk size (bytes) */
  chunkSize?: number
  /** concurrent chunks */
  concurrentChunks?: number
  /** max retries for a single chunk */
  maxRetries?: number
  /** disabled */
  disabled?: boolean
  /** height of the drag area */
  height?: string
  /** custom operation before removal (e.g. clean up server-side garbage data), return true to allow removal */
  beforeRemove?: (task: AsyncUploadTask) => boolean | Promise<boolean>
}
`

const ctxCode = `
export interface AsyncUploadCtx {
  /** file ID */
  fileId?: string
  /** other custom properties */
  [x: string]: any
}
`

const isDragger = ref<boolean>(true)

/**
 * 删除前的自定义操作：弹出确认框模拟清理服务端分片数据，确认后才允许删除
 * @param task 待删除的上传任务
 */
function beforeRemove(task: AsyncUploadTask): Promise<boolean> {
  return new Promise((resolve) => {
    const d = dialog.warning({
      title: t('confirmRemoveTitle'),
      content: t('confirmRemoveContent', { name: task.fileName }),
      positiveText: t('confirm'),
      negativeText: t('cancel'),
      onPositiveClick: async () => {
        d.loading = true

        await new Promise(resolve => setTimeout(resolve, 1000))

        d.destroy()
        resolve(true)
      },
      onNegativeClick: () => resolve(false),
      onClose: () => resolve(false)
    })
  })
}

const basicCode = `
<template>
  <NFlex align="center">
    <span>{{ t('isDragger') }}:</span>
    <NSwitch v-model:value="isDragger" />
  </NFlex>

  <AsyncUpload
    :dragger="isDragger" ins-id="demo" :init-fn="mockInitUpload"
    :upload-chunk-fn="mockUploadChunk" :merge-chunks-fn="mockMergeChunks" :before-remove="beforeRemove"
  />
</template>

<script setup lang="ts">
import { mockInitUpload, mockUploadChunk, mockMergeChunks } from '@/api/asyncUploadApi'

const isDragger = ref<boolean>(true)

function beforeRemove(task: AsyncUploadTask): Promise<boolean> {
  return new Promise((resolve) => {
    const d = dialog.warning({
      title: t('confirmRemoveTitle'),
      content: t('confirmRemoveContent', { name: task.fileName }),
      positiveText: t('confirm'),
      negativeText: t('cancel'),
      onPositiveClick: async () => {
        d.loading = true

        await new Promise(resolve => setTimeout(resolve, 1000))

        d.destroy()
        resolve(true)
      },
      onNegativeClick: () => resolve(false),
      onClose: () => resolve(false)
    })
  })
}
<\/script>
`
</script>

<template>
  <CommonPage>
    <template #header-extra>
      <NText italic>{{ t('description') }}</NText>
    </template>

    <ComponentDemos>
      <NCard :title="t('info')">
        <NScrollbar style="max-height: 360px;padding-right: 8px;">
          <NH3>{{ t('aside') }}</NH3>
          <NP>{{ t('asideContent') }}</NP>

          <NH6>{{ t('params') }}</NH6>
          <NUl>
            <NLi>{{ t('paramInsId') }}</NLi>
            <NLi>{{ t('paramInitFn') }}</NLi>
            <NCode :code="initCode" language="ts" word-wrap />
            <NLi>{{ t('paramUploadChunk') }}</NLi>
            <NCode :code="uploadChunkCode" language="ts" word-wrap />
            <NLi>{{ t('paramMergeChunks') }}</NLi>
            <NCode :code="mergeChunksCode" language="ts" word-wrap />
            <NLi>{{ t('paramOthers') }}</NLi>
            <NCode :code="otherParamsCode" language="ts" word-wrap />
          </NUl>

          <NH6 prefix="bar" type="warning">
            <NText strong type="warning">
              {{ t('notice') }}
            </NText>
          </NH6>
          <NOl>
            <NLi>{{ t('noticePinia') }}</NLi>
            <NLi>{{ t('noticeFileList') }}</NLi>
            <NCode :code="ctxCode" language="ts" word-wrap />
          </NOl>
        </NScrollbar>
      </NCard>

      <ComponentDemo :title="t('basic')" :code="basicCode">
        <NFlex align="center">
          <span>{{ t('isDragger') }}:</span>
          <NSwitch v-model:value="isDragger" />
        </NFlex>

        <AsyncUpload
          :dragger="isDragger" ins-id="demo" :init-fn="mockInitUpload"
          :upload-chunk-fn="mockUploadChunk" :merge-chunks-fn="mockMergeChunks" :before-remove="beforeRemove"
        />
      </ComponentDemo>
    </ComponentDemos>
  </CommonPage>
</template>

<i18n lang="json">
{
  "zh": {
    "description": "支持断点续传、秒传的异步上传组件（我不知道你们是否被大文件折磨过😔）",
    "isDragger": "是否拖拽上传",
    "basic": "基础用法",
    "generateFile": "生成测试文件",
    "resetMock": "重置模拟服务端",
    "mockReset": "模拟服务端已重置",
    "confirmRemoveTitle": "删除文件",
    "confirmRemoveContent": "确定删除「{name}」？",
    "confirm": "确定",
    "cancel": "取消",
    "info": "提示",
    "aside": "题外话",
    "asideContent": "说实话这种和后端接口耦合，甚至关联业务的的组件最初是不打算做的，就算实现了使用起来也不会那么好用。but 实在是被折磨的受不了了。你敢相信n多个10多G的文件丢过来，甚至更多更大，要么超时要么等着转圈圈，最终导致的结果就是来折磨我。",
    "params": "参数",
    "paramInsId": "insId（必须）：标识不同的上传实例。理论上来说这应该是具体的业务id",
    "paramInitFn": "initFn（必须）：初始化函数，最主要用来处理秒传和断点续传",
    "paramUploadChunk": "uploadChunkFn（必须）：上传分片",
    "paramMergeChunks": "mergeChunksFn（必须）：合并分片",
    "paramOthers": "其余可选参数",
    "notice": "注意事项",
    "noticePinia": "上传列表中的数据暂存于 Pinia 中，且未持久化。",
    "noticeFileList": "关于文件列表：实际上我是打算在上传组件下方添加一个上传完成后的文件列表的，但是考虑到和业务耦合太高了，所以放弃了。当每个文件上传完成后该组件会抛出 fileComplete 事件，里面包含了 AsyncUploadCtx 数据，其中的自定义属性暂时不返回！！！你可以使用该事件去自行实现文件列表。"
  },
  "en": {
    "description": "Async upload component with breakpoint resume and instant upload (I don't know if you guys have been tortured by large files😔)",
    "isDragger": "Is Drag and Drop Upload",
    "basic": "Basic",
    "generateFile": "Generate Test File",
    "resetMock": "Reset Mock Server",
    "mockReset": "Mock server has been reset",
    "confirmRemoveTitle": "Remove File",
    "confirmRemoveContent": "Delete \"{name}\"?",
    "confirm": "Confirm",
    "cancel": "Cancel",
    "info": "Info",
    "aside": "Aside",
    "asideContent": "To be honest, I didn't plan to build a component so tightly coupled with backend APIs and business logic at first, and even if implemented, it wouldn't be that easy to use. But I was really tortured by it. Can you imagine receiving dozens of files over 10GB each, or even larger? They either time out or keep spinning, and the end result is that they end up torturing me.",
    "params": "Parameters",
    "paramInsId": "insId (required): Identifies different upload instances. Theoretically, this should be a specific business ID.",
    "paramInitFn": "initFn (required): Initialization function, mainly used to handle instant upload and breakpoint resume",
    "paramUploadChunk": "uploadChunkFn (required): Upload chunks",
    "paramMergeChunks": "mergeChunksFn (required): Merge chunks",
    "paramOthers": "Other optional parameters",
    "notice": "Notes",
    "noticePinia": "The upload list data is temporarily stored in Pinia and is not persisted.",
    "noticeFileList": "About the file list: I actually planned to add a file list below the upload component for completed uploads, but gave up because it would be too tightly coupled with business logic. When each file upload is complete, the component emits a 'fileComplete' event containing AsyncUploadCtx data (custom properties are not returned for now!!!). You can use this event to implement the file list yourself."
  }
}
</i18n>
