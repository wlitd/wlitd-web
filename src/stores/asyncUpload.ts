import type { AsyncUploadTask, FileChunkState } from '@/components/ui/async-upload/types'

/**
 * Async Upload Store
 */
export const useAsyncUploadStore = defineStore('asyncUpload', () => {
  /**
   * Async Upload Tasks
   */
  const tasks = ref<AsyncUploadTask[]>([])

  /**
   * Task Map by Instance ID
   */
  const taskByIns = computed<Map<string, AsyncUploadTask[]>>(() => {
    const map = new Map<string, AsyncUploadTask[]>()
    for (const task of tasks.value) {
      const list = map.get(task.insId) ?? []
      list.push(task)
      map.set(task.insId, list)
    }
    return map
  })

  /**
   * Get Tasks by Instance ID
   * @param insId Instance ID
   * @returns Async Upload Tasks
   */
  function getTasksByIns(insId: string): AsyncUploadTask[] {
    return taskByIns.value.get(insId) ?? []
  }

  /**
   * Get Task by Task ID
   * @param taskId Task ID
   * @returns Async Upload Task
   */
  function getTask(taskId: string): AsyncUploadTask | undefined {
    return tasks.value.find(task => task.id === taskId)
  }

  /**
   * Add Task
   * @param task Async Upload Task
   */
  function addTask(task: AsyncUploadTask): void {
    tasks.value.push(task)
  }

  /**
   * Update Task
   * @param taskId Task ID
   * @param patch Partial Async Upload Task
   */
  function updateTask(taskId: string, patch: Partial<AsyncUploadTask>): void {
    const task = getTask(taskId)
    if (task)
      Object.assign(task, patch)
  }

  /**
   * Update Chunk
   * @param taskId Task ID
   * @param index Chunk Index
   * @param patch Partial File Chunk State
   */
  function updateChunk(taskId: string, index: number, patch: Partial<FileChunkState>): void {
    const task = getTask(taskId)
    if (task) {
      const chunk = task.chunks[index]
      if (chunk)
        Object.assign(chunk, patch)
    }
  }

  /**
   * Remove Task
   * @param taskId Task ID
   */
  function removeTask(taskId: string): void {
    const idx = tasks.value.findIndex(task => task.id === taskId)
    if (idx >= 0) {
      tasks.value[idx].abortController.abort()
      tasks.value.splice(idx, 1)
    }
  }

  /**
   * Clear Completed Tasks
   * @param insId Instance ID
   */
  function clearCompleted(insId: string): void {
    tasks.value = tasks.value.filter(task => task.insId !== insId || task.status !== 'completed')
  }

  return {
    taskByIns,
    getTasksByIns,
    getTask,
    addTask,
    updateTask,
    updateChunk,
    removeTask,
    clearCompleted
  }
})
