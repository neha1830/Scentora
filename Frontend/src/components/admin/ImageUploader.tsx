import { useRef, useState } from 'react'
import { getToken } from '../../contexts/AuthContext'
import { APP_CONFIG } from '../../config/constants'

interface Props {
  value: string
  onChange: (url: string) => void
  folder?: string
  label?: string
  kind?: 'image' | 'video'
}

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024
const SKIP_COMPRESS_BYTES = 400 * 1024
const MAX_DIMENSION = 1600
const JPEG_QUALITY = 0.82

async function prepareUploadFile(file: File): Promise<File> {
  if (file.type === 'image/gif' || file.size <= SKIP_COMPRESS_BYTES) {
    return file
  }

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_DIMENSION / bitmap.width, MAX_DIMENSION / bitmap.height)
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return file
  }

  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise<Blob | null>(resolve => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
  })
  if (!blob) return file

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'image'
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' })
}

export function ImageUploader({ value, onChange, folder = 'products', label = 'Product Image', kind = 'image' }: Props) {
  const [uploading, setUploading] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const maxBytes = kind === 'video' ? 40 * 1024 * 1024 : MAX_UPLOAD_BYTES
    if (file.size > maxBytes) {
      setError(kind === 'video' ? 'Video is too large. Please use a file under 40 MB.' : 'Image is too large. Please use a file under 15 MB.')
      if (inputRef.current) inputRef.current.value = ''
      return
    }

    setUploading(true)
    setError('')
    setStatus(kind === 'video' ? 'Uploading…' : 'Optimizing…')

    try {
      const uploadFile = kind === 'video' ? file : await prepareUploadFile(file)
      setStatus('Uploading…')

      const fd = new FormData()
      fd.append('file', uploadFile)
      fd.append('folder', folder)

      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      })
      const contentType = res.headers.get('content-type') || ''
      const data = contentType.includes('application/json')
        ? await res.json()
        : null
      if (res.status === 413) {
        throw new Error('Image is too large for the server. Try a smaller file.')
      }
      if (!res.ok) {
        throw new Error(
          (data && typeof data === 'object' && 'error' in data && data.error) ||
            `Upload failed (${res.status})`,
        )
      }
      if (!data?.url) throw new Error('Upload failed — no URL returned.')
      onChange(data.url)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed'
      setError(
        msg === 'Load failed'
          ? 'Could not reach the server. Check your connection and try again.'
          : msg,
      )
    } finally {
      setUploading(false)
      setStatus('')
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>

      {value ? (
        <div className={`relative mb-3 rounded-lg overflow-hidden border border-gray-200 group ${kind === 'video' ? 'w-full max-w-sm aspect-video' : 'w-32 h-32'}`}>
          {kind === 'video' ? (
            <video src={value} className="w-full h-full object-cover" muted playsInline />
          ) : (
            <img src={value} alt="preview" className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button
              type="button"
              onClick={() => onChange('')}
              className="text-white text-xs bg-red-500 rounded px-2 py-1"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          className="w-32 h-32 mb-3 rounded-lg border-2 border-dashed border-gray-200 flex flex-col items-center justify-center cursor-pointer hover:border-amber-400 hover:bg-amber-50 transition-all"
        >
          <svg className="w-6 h-6 text-gray-400 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-xs text-gray-400">{kind === 'video' ? 'Upload video' : 'Upload image'}</span>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50 font-medium shadow-sm"
        >
          {uploading ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-gray-200 border-t-amber-500 rounded-full animate-spin" />
              {status || 'Uploading…'}
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              {value ? 'Replace' : 'Choose file'}
            </>
          )}
        </button>

        {value && (
          <span className="text-xs text-gray-400 truncate max-w-[200px]" title={value}>
            {value.split('/').pop()}
          </span>
        )}
      </div>

      {!uploading && kind === 'image' && (
        <p className="mt-1.5 text-xs text-gray-400">
          Large images are auto-resized for faster upload.
        </p>
      )}

      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept={kind === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp,image/gif'}
        className="hidden"
        onChange={handleFile}
      />
    </div>
  )
}
