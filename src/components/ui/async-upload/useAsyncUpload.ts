import type { ComposerTranslation } from 'vue-i18n'
import type { AsyncUploadChunkRes, AsyncUploadInitRes, AsyncUploadMergeRes, AsyncUploadTask, FileChunkState } from './types'

export interface UseAsyncUploadOptions {
  /** 分片并发数 */
  concurrentChunks: number
  /** 单分片最大重试次数 */
  maxRetries: number
  /** 任务完成时的回调（秒传或分片合并成功后），传入 taskId */
  onFileComplete?: (taskId: string) => void
}

/** 分片失败后的重试间隔（毫秒） */
const RETRY_DELAY = 1000

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export function useAsyncUpload(
  t: ComposerTranslation,
  options: UseAsyncUploadOptions,
  initFn: (fileMd5: string) => Promise<AsyncUploadInitRes>,
  uploadChunkFn: (index: number, chunk: Blob, fileMd5: string) => Promise<AsyncUploadChunkRes>,
  mergeChunksFn: (fileMd5: string, totalChunks: number) => Promise<AsyncUploadMergeRes>
) {
  const { concurrentChunks, maxRetries } = options
  const { addTask, getTask, updateTask, updateChunk } = useAsyncUploadStore()

  /**
   * 根据文件与分片大小创建分片列表
   * @param file 文件
   * @param chunkSize 分片大小（字节）
   * @returns 分片状态列表
   */
  function createChunks(file: File, chunkSize: number): FileChunkState[] {
    const chunks: FileChunkState[] = []
    const total = Math.max(1, Math.ceil(file.size / chunkSize))
    for (let i = 0; i < total; i++) {
      const start = i * chunkSize
      const end = Math.min(start + chunkSize, file.size)
      chunks.push({
        index: i,
        start,
        end,
        status: 'pending',
        retries: 0
      })
    }
    return chunks
  }

  /**
   * 添加文件并创建上传任务
   * @param insId 实例 ID
   * @param file 文件
   * @param chunkSize 分片大小（字节）
   * @returns 任务 ID
   */
  async function addFile(insId: string, file: File, chunkSize: number): Promise<string> {
    const taskId = crypto.randomUUID()
    const chunks = createChunks(file, chunkSize)
    const fileMd5 = await calculateFileMD5(file)

    const abortController = markRaw(new AbortController())
    addTask({
      id: taskId,
      insId,
      status: 'pending',
      file,
      fileName: file.name,
      fileSize: file.size,
      fileMd5,
      ext: file.name.split('.').pop() || '',
      chunks,
      progress: 0,
      abortController
    })

    return taskId
  }

  /**
   * 计算任务已完成分片对应的进度百分比
   * @param task 上传任务
   */
  function calcProgress(task: AsyncUploadTask): number {
    const completed = task.chunks.filter(chunk => chunk.status === 'completed').length
    return Math.round((completed / task.chunks.length) * 100)
  }

  /**
   * 上传单个分片（含失败重试与中止支持）
   * @param task 上传任务
   * @param chunk 分片
   */
  async function uploadSingleChunk(task: AsyncUploadTask, chunk: FileChunkState): Promise<void> {
    const signal = task.abortController.signal
    const blob = task.file.slice(chunk.start, chunk.end)

    for (let attempt = 0; ; attempt++) {
      // 任务被暂停/取消时停止上传
      if (signal.aborted)
        return

      updateChunk(task.id, chunk.index, { status: 'uploading' })
      try {
        const res = await uploadChunkFn(chunk.index, blob, task.fileMd5)
        // 上传返回前任务已被暂停，分片保持 pending 以便续传
        if (signal.aborted)
          return
        if (!res.success)
          throw new Error(t('chunkUploadFailed', { index: chunk.index }))

        updateChunk(task.id, chunk.index, { status: 'completed' })
        updateTask(task.id, { progress: calcProgress(task) })
        return
      } catch (error) {
        if (signal.aborted)
          return

        // 重试次数耗尽：标记分片失败并中止整个任务
        if (attempt >= maxRetries) {
          updateChunk(task.id, chunk.index, { status: 'failed', retries: attempt })
          task.abortController.abort()
          updateTask(task.id, {
            status: 'failed',
            error: error instanceof Error ? error.message : t('uploadFailed')
          })
          throw error
        }

        updateChunk(task.id, chunk.index, { status: 'pending', retries: attempt + 1 })
        await sleep(RETRY_DELAY)
      }
    }
  }

  /**
   * 并发上传剩余分片
   * @param task 上传任务
   */
  async function uploadChunks(task: AsyncUploadTask): Promise<void> {
    const queue = task.chunks.filter(chunk => chunk.status === 'pending')
    if (queue.length === 0)
      return

    const signal = task.abortController.signal
    const workerCount = Math.min(concurrentChunks, queue.length)

    async function worker(): Promise<void> {
      while (!signal.aborted) {
        const chunk = queue.shift()
        if (!chunk)
          return
        await uploadSingleChunk(task, chunk)
      }
    }

    await Promise.all(Array.from({ length: workerCount }, () => worker()))
  }

  /**
   * 开始（或继续）上传任务，支持秒传与断点续传
   * @param taskId 任务 ID
   */
  async function startUpload(taskId: string): Promise<void> {
    const task = getTask(taskId)
    if (!task || task.status === 'uploading' || task.status === 'completed')
      return

    // 任务可能因暂停/失败而中止过，需要重建中断控制器
    if (task.abortController.signal.aborted)
      updateTask(taskId, { abortController: markRaw(new AbortController()) })

    // 捕获本次上传会话的控制器，用于识别会话是否过期
    const controller = getTask(taskId)!.abortController
    updateTask(taskId, { status: 'uploading' })

    try {
      // 初始化上传任务（可能命中秒传或返回历史已上传分片）
      const { fileId, isCompleted, uploadedChunks } = await initFn(task.fileMd5)
      // init 期间任务可能被暂停，丢弃过期会话的结果
      const current = getTask(taskId)
      if (!current || current.abortController !== controller || controller.signal.aborted)
        return

      // 秒传：服务端已存在完整文件
      if (isCompleted) {
        updateTask(taskId, {
          status: 'completed',
          progress: 100,
          asyncUploadCtx: { fileId }
        })
        options.onFileComplete?.(taskId)
        return
      }

      // 标记历史已上传分片（断点续传）
      for (const idx of uploadedChunks) {
        updateChunk(taskId, idx, { status: 'completed' })
      }
      updateTask(taskId, { status: 'uploading', progress: calcProgress(current) })

      // 并发上传剩余分片
      await uploadChunks(current)
      const afterUpload = getTask(taskId)
      // 上传期间任务可能被暂停或已失败，无需继续
      if (!afterUpload || afterUpload.abortController !== controller || controller.signal.aborted)
        return
      if (afterUpload.status !== 'uploading')
        return

      // 合并分片
      const { fileId: mergedFileId } = await mergeChunksFn(afterUpload.fileMd5, afterUpload.chunks.length)
      const finalTask = getTask(taskId)
      if (!finalTask || finalTask.abortController !== controller || controller.signal.aborted)
        return
      updateTask(taskId, {
        status: 'completed',
        progress: 100,
        asyncUploadCtx: { fileId: mergedFileId }
      })
      options.onFileComplete?.(taskId)
    } catch (error) {
      // 主动暂停/取消触发的错误不应标记为失败
      const failedTask = getTask(taskId)
      if (!failedTask || failedTask.abortController !== controller || controller.signal.aborted)
        return
      updateTask(taskId, {
        status: 'failed',
        error: error instanceof Error ? error.message : t('uploadFailed')
      })
    }
  }

  /**
   * 暂停任务（已上传分片会保留，用于后续续传）
   * @param taskId 任务 ID
   */
  async function pauseTask(taskId: string): Promise<void> {
    const task = getTask(taskId)
    if (!task || task.status !== 'uploading')
      return

    task.abortController.abort()
    for (const chunk of task.chunks) {
      if (chunk.status === 'uploading')
        updateChunk(taskId, chunk.index, { status: 'pending' })
    }
    updateTask(taskId, { status: 'paused' })
  }

  /**
   * 继续已暂停的任务（断点续传）
   * @param taskId 任务 ID
   */
  async function resumeTask(taskId: string): Promise<void> {
    const task = getTask(taskId)
    if (!task || task.status !== 'paused')
      return

    await startUpload(taskId)
  }

  /**
   * 重试失败的任务（仅重传失败分片）
   * @param taskId 任务 ID
   */
  async function retryTask(taskId: string): Promise<void> {
    const task = getTask(taskId)
    if (!task || task.status !== 'failed')
      return

    for (const chunk of task.chunks) {
      if (chunk.status === 'failed')
        updateChunk(taskId, chunk.index, { status: 'pending', retries: 0 })
    }
    await startUpload(taskId)
  }

  return {
    addFile,
    startUpload,
    pauseTask,
    resumeTask,
    retryTask
  }
}
