# AsyncUpload

An async chunked file upload component with drag-and-drop support, breakpoint resume, and instant upload via MD5 deduplication.

## Features

- Drag-and-drop file upload zone with file type / size validation
- Chunked upload with configurable concurrency and per-chunk retry
- Breakpoint resume — only re-uploads failed or pending chunks
- Instant upload via MD5 deduplication (server-side)
- Pause / resume / retry per file
- Floating upload list with file-type icons (vscode-icons)
- Bottom-aligned loading bar on each list item
- Custom `beforeRemove` hook for server-side cleanup before deleting a task
- `fileComplete` event fired per completed file, carrying upload context
- Theme-aware styling via Naive UI `useThemeVars`

## Props

| Name | Type | Default | Description |
|------|------|---------|-------------|
| insId | `string` | **required** | Instance ID for isolating tasks across multiple `<AsyncUpload>` |
| dragger | `boolean` | `true` | Whether the upload zone acts as a drag-and-drop area |
| accept | `string` | `undefined` | File type filter, same as native `<input accept>`, e.g. `'.png,image/*'` |
| maxFileSize | `number` | `1073741824` (1 GB) | Maximum size per file in bytes |
| chunkSize | `number` | `5242880` (5 MB) | Size of each upload chunk in bytes |
| concurrentChunks | `number` | `3` | Number of chunks uploaded simultaneously |
| maxRetries | `number` | `3` | Max retries per failed chunk before marking the task as failed |
| disabled | `boolean` | `false` | Disable the upload zone |
| height | `string` | `'200px'` | Height of the drag-and-drop zone |
| initFn | `(fileMd5: string) => Promise<AsyncUploadInitRes>` | **required** | Callback to initialize an upload session on the server |
| uploadChunkFn | `(index: number, chunk: Blob, fileMd5: string) => Promise<AsyncUploadChunkRes>` | **required** | Callback to upload a single chunk |
| mergeChunksFn | `(fileMd5: string, totalChunks: number) => Promise<AsyncUploadMergeRes>` | **required** | Callback to request server-side chunk merging |
| beforeRemove | `(task: AsyncUploadTask) => boolean \| Promise<boolean>` | `undefined` | Hook called before removing a task; return `false` to cancel deletion. Use this to notify the server to clean up partial chunk data. |

### AsyncUploadCtx

| Property | Type | Description |
|----------|------|-------------|
| fileId | `string` | The server-side file ID returned after a successful upload |
| [x: string] | `any` | Arbitrary additional metadata |

### AsyncUploadInitRes

| Property | Type | Description |
|----------|------|-------------|
| fileId | `string` | Server-side file ID |
| isCompleted | `boolean` | Whether the file already exists (instant upload / deduplication) |
| uploadedChunks | `number[]` | Indices of chunks the server has already received (breakpoint resume) |

### AsyncUploadChunkRes

| Property | Type | Description |
|----------|------|-------------|
| index | `number` | Chunk index this response corresponds to |
| success | `boolean` | Whether the chunk was uploaded successfully |

### AsyncUploadMergeRes

| Property | Type | Description |
|----------|------|-------------|
| fileId | `string` | The merged file ID on the server |

## Events

| Name | Parameters | Description |
|------|------------|-------------|
| fileComplete | `asyncUploadCtx?: AsyncUploadCtx` | Fired when a single file finishes uploading (both instant-upload and normal merge) |

## Slots

| Name | Description |
|------|-------------|
| default | Content inside the upload zone (e.g., custom hint text or icons) |

## Methods

These are exposed via `defineExpose` and can be accessed through a template ref of type `AsyncUploadInst`:

| Name | Parameters | Returns | Description |
|------|------------|---------|-------------|
| uploadFiles | `files: File[]` | `Promise<string[]>` | Add files and start uploading them automatically; returns task IDs |
| removeTask | `taskId: string` | `void` | Remove a task by ID (triggers `beforeRemove` if provided) |
| clearCompleted | - | `void` | Remove all completed tasks of the current instance |

## Usage

### Basic

```vue
<script setup lang="ts">
import type { AsyncUploadInst } from '@/components/ui/async-upload/types'
import { mockInitUpload, mockMergeChunks, mockUploadChunk } from '@/api/asyncUploadApi'

const uploadRef = ref<AsyncUploadInst>()
</script>

<template>
  <AsyncUpload
    ref="uploadRef"
    ins-id="demo"
    :init-fn="mockInitUpload"
    :upload-chunk-fn="mockUploadChunk"
    :merge-chunks-fn="mockMergeChunks"
  />
</template>
```

### With fileComplete event

```vue
<script setup lang="ts">
import type { AsyncUploadCtx, AsyncUploadInst } from '@/components/ui/async-upload/types'
import { mockInitUpload, mockMergeChunks, mockUploadChunk } from '@/api/asyncUploadApi'

const uploadRef = ref<AsyncUploadInst>()

function handleFileComplete(ctx?: AsyncUploadCtx): void {
  console.log('Upload complete, fileId:', ctx?.fileId)
  // Perform post-upload actions: attach to record, navigate, etc.
}
</script>

<template>
  <AsyncUpload
    ref="uploadRef"
    ins-id="demo"
    :init-fn="mockInitUpload"
    :upload-chunk-fn="mockUploadChunk"
    :merge-chunks-fn="mockMergeChunks"
    @file-complete="handleFileComplete"
  />
</template>
```

### With beforeRemove hook

```vue
<script setup lang="ts">
import type { AsyncUploadTask } from '@/components/ui/async-upload/types'
import { mockInitUpload, mockMergeChunks, mockUploadChunk } from '@/api/asyncUploadApi'

/** Confirm deletion and request server to clean up partial chunks */
async function beforeRemove(task: AsyncUploadTask): Promise<boolean> {
  // Call your API here to clean up server-side chunk data
  // const result = await cleanChunksApi(task.fileMd5)
  return new Promise((resolve) => {
    dialog.warning({
      title: 'Remove file',
      content: `Remove "${task.fileName}"? Uploaded chunks will be cleaned up.`,
      positiveText: 'Confirm',
      negativeText: 'Cancel',
      onPositiveClick: () => resolve(true),
      onNegativeClick: () => resolve(false),
      onClose: () => resolve(false)
    })
  })
}
</script>

<template>
  <AsyncUpload
    ins-id="with-before-remove"
    :init-fn="mockInitUpload"
    :upload-chunk-fn="mockUploadChunk"
    :merge-chunks-fn="mockMergeChunks"
    :before-remove="beforeRemove"
  />
</template>
```

### Controlling chunk size and concurrency

```vue
<template>
  <AsyncUpload
    ins-id="tuned"
    :chunk-size="2 * 1024 * 1024"
    :concurrent-chunks="5"
    :max-retries="5"
    :init-fn="mockInitUpload"
    :upload-chunk-fn="mockUploadChunk"
    :merge-chunks-fn="mockMergeChunks"
  />
</template>
```

### Multiple instances

Each `<AsyncUpload>` with a different `ins-id` manages its own task list independently:

```vue
<template>
  <NFlex vertical>
    <AsyncUpload ins-id="docs" accept=".pdf,.doc,.docx" :init-fn="uploadDocs" ... />
    <AsyncUpload ins-id="images" accept="image/*" :init-fn="uploadImages" ... />
  </NFlex>
</template>
```

## Tips

### Custom upload zone content

Use the default slot to provide custom hints or branding inside the drag-and-drop area:

```vue
<AsyncUpload ins-id="custom" ...>
  <div class="flex flex-col items-center gap-2">
    <div class="i-lucide:upload-cloud text-4xl opacity-30" />
    <span class="text-lg font-medium">Drop files here</span>
    <span class="text-sm opacity-50">or click to browse</span>
  </div>
</AsyncUpload>
```

### File type icons

The upload list automatically displays file-type icons from `@iconify-json/vscode-icons`. Supported extensions include PDF, Word, Excel, PowerPoint, images, videos, audio, archives, and common code files. Unrecognized types fall back to a generic file icon.
