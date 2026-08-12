import type { AsyncUploadChunkRes, AsyncUploadInitRes, AsyncUploadMergeRes } from '@/components/ui/async-upload/types'

/**
 * 模拟后端接口的配置项
 */
export interface MockUploadOptions {
  /** 模拟网络延迟（毫秒），默认 300 */
  latency?: number
  /** 模拟分片上传失败率（0~1），默认 0.1 */
  failRate?: number
  /** 模拟断点续传：初始化时已上传分片的数量，默认 0 */
  preUploadedCount?: number
}

/** 模拟服务端的上传记录 */
interface MockUploadRecord {
  /** 文件 ID */
  fileId: string
  /** 文件 MD5 */
  fileMd5: string
  /** 已上传的分片索引 */
  uploadedChunks: Set<number>
  /** 分片数据 */
  chunks: Map<number, Blob>
  /** 是否已合并完成 */
  isMerged: boolean
}

/** 模拟服务端数据库 */
const mockDb = new Map<string, MockUploadRecord>()

/**
 * 模拟网络延迟
 * @param ms 延迟毫秒数
 */
function mockDelay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 重置模拟服务端数据（清空所有上传记录）
 */
export function resetMockUpload(): void {
  mockDb.clear()
}

/**
 * 模拟后端接口：初始化上传任务
 * 已合并完成的文件直接返回 isCompleted（秒传）；否则返回历史已上传分片（断点续传）
 * @param fileMd5 文件 MD5
 * @param options 模拟配置
 * @returns 初始化响应
 */
export async function mockInitUpload(fileMd5: string, options: MockUploadOptions = {}): Promise<AsyncUploadInitRes> {
  const { latency = 300, preUploadedCount = 0 } = options
  await mockDelay(latency)

  let record = mockDb.get(fileMd5)
  // 服务端已存在完整文件：秒传
  if (record?.isMerged) {
    return { fileId: record.fileId, isCompleted: true, uploadedChunks: [] }
  }

  if (!record) {
    record = {
      fileId: crypto.randomUUID(),
      fileMd5,
      uploadedChunks: new Set(),
      chunks: new Map(),
      isMerged: false
    }
    // 模拟历史已上传的分片（断点续传场景）
    for (let i = 0; i < preUploadedCount; i++) {
      record.uploadedChunks.add(i)
    }
    mockDb.set(fileMd5, record)
  }

  return {
    fileId: record.fileId,
    isCompleted: false,
    uploadedChunks: Array.from(record.uploadedChunks)
  }
}

/**
 * 模拟后端接口：上传分片
 * 已存在的分片幂等返回成功；按 failRate 模拟随机失败
 * @param index 分片索引
 * @param chunk 分片数据
 * @param fileMd5 文件 MD5
 * @param options 模拟配置
 * @returns 分片上传响应
 */
export async function mockUploadChunk(
  index: number,
  chunk: Blob,
  fileMd5: string,
  options: MockUploadOptions = {}
): Promise<AsyncUploadChunkRes> {
  const { latency = 300, failRate = 0.1 } = options
  await mockDelay(latency)

  const record = mockDb.get(fileMd5)
  // 未初始化或分片已存在：幂等成功
  if (!record || record.uploadedChunks.has(index)) {
    return { index, success: true }
  }
  // 模拟随机失败
  if (Math.random() < failRate) {
    return { index, success: false }
  }

  record.uploadedChunks.add(index)
  record.chunks.set(index, chunk)
  return { index, success: true }
}

/**
 * 模拟后端接口：合并分片
 * 校验分片完整性后标记合并完成，之后同一文件再次上传将命中秒传
 * @param fileMd5 文件 MD5
 * @param totalChunks 总分片数
 * @param options 模拟配置
 * @returns 合并响应
 */
export async function mockMergeChunks(
  fileMd5: string,
  totalChunks: number,
  options: MockUploadOptions = {}
): Promise<AsyncUploadMergeRes> {
  const { latency = 300 } = options
  await mockDelay(latency)

  const record = mockDb.get(fileMd5)
  if (!record) {
    throw new Error(`File not initialized: ${fileMd5}`)
  }
  // 校验分片完整性
  for (let i = 0; i < totalChunks; i++) {
    if (!record.uploadedChunks.has(i)) {
      throw new Error(`Chunk ${i} missing, only ${record.uploadedChunks.size}/${totalChunks} uploaded`)
    }
  }
  // 合并分片数据（模拟服务端落盘）
  const merged = new Blob(
    Array.from({ length: totalChunks }, (_, i) => record.chunks.get(i)!),
    { type: 'application/octet-stream' }
  )
  if (merged.size === 0) {
    throw new Error('Merged file is empty')
  }

  record.isMerged = true
  return { fileId: record.fileId }
}
