import { Play, Pause, Download, Database, Eye } from 'lucide-react'
import { useEffect } from 'react'
import { useStore } from '../store/useStore'
import { twMerge } from 'tailwind-merge'

export default function Header() {
  const playing = useStore((s) => s.playing)
  const setPlaying = useStore((s) => s.setPlaying)
  const currentTime = useStore((s) => s.currentTime)
  const setCurrentTime = useStore((s) => s.setCurrentTime)
  const duration = useStore((s) => s.timeline.duration)
  const exportJSON = useStore((s) => s.exportJSON)
  const loadDemoData = useStore((s) => s.loadDemoData)
  const previewMode = useStore((s) => s.previewMode)
  const setPreviewMode = useStore((s) => s.setPreviewMode)

  useEffect(() => {}, [])

  const handleExport = () => {
    const data = exportJSON()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'project.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={twMerge('panel flex items-center justify-between px-4 py-3')}> 
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-lg bg-brand-500/20 grid place-items-center">
          <span className="text-brand-400 font-bold">HB</span>
        </div>
        <div className="text-xl font-semibold">Elephant Shrew Editor</div>
        <div className="text-sm text-gray-400">Dual-Pane Editor</div>
      </div>
      <div className="flex items-center gap-2">
        <button
          className={twMerge('inline-flex items-center gap-2 rounded-lg px-3 py-2 bg-gray-800 hover:bg-gray-700 transition')}
          onClick={() => setPreviewMode(!previewMode)}
        >
          <Eye size={18} />
          <span>{previewMode ? '退出预览' : '预览模式'}</span>
        </button>
        <button
          className={twMerge('inline-flex items-center gap-2 rounded-lg px-3 py-2 bg-gray-800 hover:bg-gray-700 transition')}
          onClick={() => loadDemoData()}
        >
          <Database size={18} />
          <span>Load Demo Data</span>
        </button>
        <button
          className={twMerge('inline-flex items-center gap-2 rounded-lg px-3 py-2 bg-brand-600 hover:bg-brand-500 transition')}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
          <span>{playing ? '暂停' : '播放'}</span>
        </button>
        <button
          className={twMerge('inline-flex items-center gap-2 rounded-lg px-3 py-2 bg-gray-800 hover:bg-gray-700 transition')}
          onClick={handleExport}
        >
          <Download size={18} />
          <span>导出 JSON</span>
        </button>
        <div className="ml-2 text-sm text-gray-400">{currentTime.toFixed(2)} / {duration.toFixed(2)}s</div>
      </div>
    </div>
  )
}