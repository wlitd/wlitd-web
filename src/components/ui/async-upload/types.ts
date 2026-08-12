export interface AsyncUploadProps {
  /** 实例 ID，用于区分不同组件实例的上传任务 */
  insId: string
  /** 是否拖拽上传 */
  dragger?: boolean
  /** 文件格式限制，同原生 input accept，如 '.png,image/*' */
  accept?: string
  /** 单文件最大体积（字节） */
  maxFileSize?: number
  /** 分片大小（字节） */
  chunkSize?: number
  /** 分片并发数 */
  concurrentChunks?: number
  /** 单分片最大重试次数 */
  maxRetries?: number
  /** 禁用 */
  disabled?: boolean
  /** 拖拽区高度 */
  height?: string
  /** 初始化上传任务的函数 */
  initFn: (fileMd5: string) => Promise<AsyncUploadInitRes>
  /** 上传分片的函数 */
  uploadChunkFn: (index: number, chunk: Blob, fileMd5: string) => Promise<AsyncUploadChunkRes>
  /** 合并分片的函数 */
  mergeChunksFn: (fileMd5: string, totalChunks: number) => Promise<AsyncUploadMergeRes>
  /** 删除前的自定义操作（如清理服务端垃圾数据），返回 true 才允许删除 */
  beforeRemove?: (task: AsyncUploadTask) => boolean | Promise<boolean>
}

export interface UploadZoneProps {
  /** 是否拖拽上传 */
  dragger?: boolean
  /** 文件格式限制，同原生 input accept，如 '.png,image/*' */
  accept?: string
  /** 单文件最大体积（字节） */
  maxFileSize: number
  /** 禁用 */
  disabled: boolean
  /** 拖拽区高度 */
  height: string
}

export type FileChunkStatus = 'pending' | 'uploading' | 'completed' | 'failed'

export interface FileChunkState {
  /** 分片索引 */
  index: number
  /** 分片开始字节 */
  start: number
  /** 分片结束字节 */
  end: number
  /** 分片状态 */
  status: FileChunkStatus
  /** 分片重试次数 */
  retries: number
}

export type AsyncUploadStatus = 'pending' | 'uploading' | 'paused' | 'completed' | 'failed'

export interface AsyncUploadCtx {
  /** 文件 ID */
  fileId?: string
  /** 其他自定义属性 */
  [x: string]: any
}

export interface AsyncUploadTask {
  /** 任务 ID */
  id: string
  /** 实例 ID */
  insId: string
  /** 任务状态 */
  status: AsyncUploadStatus
  /** 任务进度 */
  progress: number
  /** 文件对象 */
  file: File
  /** 文件名 */
  fileName: string
  /** 文件大小 */
  fileSize: number
  /** 文件 MD5 */
  fileMd5: string
  /** 文件扩展名 */
  ext: string
  /** 分片列表 */
  chunks: FileChunkState[]
  /** 错误信息 */
  error?: string
  /** 中断控制器 */
  abortController: AbortController
  /** 上传上下文 */
  asyncUploadCtx?: AsyncUploadCtx
}

export interface FileListProps {
  /** 上传任务列表 */
  tasks: AsyncUploadTask[]
  /** 删除前的自定义操作，返回 true 才允许删除 */
  beforeRemove?: (task: AsyncUploadTask) => boolean | Promise<boolean>
}

export type AsyncUploadInst = InstanceType<typeof AsyncUpload>

/* ============================================================
 *  以下为后端接口的所需的基础响应类型，可以考虑 extends 该类型
 * ============================================================ */

/** 初始化上传任务的响应类型 */
export interface AsyncUploadInitRes {
  /** 文件 ID */
  fileId: string
  /** 是否上传完成 */
  isCompleted: boolean
  /** 已上传的分片列表 */
  uploadedChunks: number[]
}

/** 上传分片的响应类型 */
export interface AsyncUploadChunkRes {
  /** 分片索引 */
  index: number
  /** 是否上传成功 */
  success: boolean
}

/** 合并分片的响应类型 */
export interface AsyncUploadMergeRes {
  /** 文件 ID */
  fileId: string
}
