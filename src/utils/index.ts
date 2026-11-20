import SparkMD5 from 'spark-md5'

/**
 * 获取环境变量
 * @param key 环境变量键名
 */
export function getEnv(key: string): string {
  const env = import.meta.env

  return env[key]
}

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB']
/**
 * 格式化文件大小
 * @param bytes 文件大小
 */
export function formatFileSize(bytes: number): string {
  if (Number.isNaN(bytes) || bytes <= 0)
    return '0 B'
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  const value = bytes / 1024 ** i
  return `${value.toFixed(value >= 100 || i === 0 ? 0 : 2)} ${SIZE_UNITS[i]}`
}

const MD5_CHUNK_SIZE = 10 * 1024 * 1024 // 10MB
/**
 * 计算文件的MD5值
 * @param file 文件
 */
export function calculateFileMD5(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks = Math.ceil(file.size / MD5_CHUNK_SIZE)
    let currentChunk = 0
    const spark = new SparkMD5.ArrayBuffer()
    const fileReader = new FileReader()

    fileReader.onload = function (e) {
      if (e.target?.result) {
        spark.append(e.target.result as ArrayBuffer)
        currentChunk++

        if (currentChunk < chunks) {
          loadNext()
        } else {
          resolve(spark.end())
        }
      }
    }

    fileReader.onerror = (err) => {
      reject(err)
    }

    function loadNext() {
      const start = currentChunk * MD5_CHUNK_SIZE
      const end = ((start + MD5_CHUNK_SIZE) >= file.size) ? file.size : start + MD5_CHUNK_SIZE

      fileReader.readAsArrayBuffer(file.slice(start, end))
    }

    loadNext()
  })
}
