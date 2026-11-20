import { describe, expect, it } from 'vitest'

describe('formatFileSize', () => {
  it('should return 0 B for 0 bytes', () => {
    expect(formatFileSize(0)).toBe('0 B')
  })
  it('should return 0 B for invalid numbers', () => {
    expect(formatFileSize(-1)).toBe('0 B')
    expect(formatFileSize(Number.NaN)).toBe('0 B')
  })
  it('should return the correct file size', () => {
    expect(formatFileSize(1024)).toBe('1.00 KB')
    expect(formatFileSize(1024 * 1024 * 2)).toBe('2.00 MB')
    expect(formatFileSize(1024 * 1024 * 1024 * 3)).toBe('3.00 GB')
  })
})

describe('calculateFileMD5', () => {
  it('should return the correct MD5 for empty file', async () => {
    const file = new File([], 'empty.bin')
    await expect(calculateFileMD5(file)).resolves.toBe(
      'd41d8cd98f00b204e9800998ecf8427e'
    )
  })
})
