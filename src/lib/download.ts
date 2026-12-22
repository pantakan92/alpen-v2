import { capability, isPreview } from './env'
import { toast } from './bus'

/** Offer a generated file. In the Claude preview the platform asks first; elsewhere it is a normal download. */
export const saveFile = (name: string, text: string, mime = 'text/plain') => saveBlob(name, new Blob([text], { type: `${mime};charset=utf-8` }))
export async function saveBlob(name: string, blob: Blob): Promise<boolean> {
  if (isPreview) {
    const dl = await capability<{ save(o: { filename: string; data: Blob }): Promise<unknown> }>('downloads')
    if (!dl) {
      toast('ที่นี่ดาวน์โหลดไฟล์ไม่ได้')
      return false
    }
    try {
      await dl.save({ filename: name, data: blob })
      return true
    } catch {
      toast('ยังไม่ได้บันทึกไฟล์')
      return false
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  return true
}
