import { useStore } from '../store/useStore'
import { twMerge } from 'tailwind-merge'
import { clsx } from 'clsx'
import AudioWaveform from './AudioWaveform'

function WaveformBar() {
  const timeline = useStore((s) => s.timeline)
  const currentTime = useStore((s) => s.currentTime)
  const setCurrentTime = useStore((s) => s.setCurrentTime)

  const pct = (currentTime / timeline.duration) * 100

  const onSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
    const t = (x / rect.width) * timeline.duration
    setCurrentTime(t)
  }

  return (
    <div
      className="group rounded-lg h-24 bg-gray-900 border border-gray-800 relative overflow-hidden select-none"
      onMouseDown={onSeek}
      onMouseMove={(e) => {
        if (e.buttons === 1) onSeek(e)
      }}
    >
      <div className="absolute inset-0 flex">
        {timeline.nodes.map((n) => {
          const width = ((n.end - n.start) / timeline.duration) * 100
          return (
            <div
              key={n.id}
              style={{ width: `${width}%` }}
              className="h-full bg-gradient-to-b from-brand-600/30 to-brand-600/10 border-r border-gray-800"
              title={`${n.zh} / ${n.en}`}
            />
          )
        })}
      </div>
      <div
        className="absolute top-0 bottom-0 w-px bg-brand-400 shadow-[0_0_0_1px_rgba(32,111,255,0.6)]"
        style={{ left: `${pct}%` }}
      />
      <div className="absolute bottom-1 right-2 text-[11px] text-gray-400">{currentTime.toFixed(2)}s</div>
    </div>
  )
}

export default function ScriptWaveformPanel() {
  const nodes = useStore((s) => s.timeline.nodes)
  const selectedId = useStore((s) => s.selectedNodeId)
  const jumpToNode = useStore((s) => s.jumpToNode)
  const currentTime = useStore((s) => s.currentTime)

  return (
    <div className="panel h-full flex flex-col">
      <div className="p-3 border-b border-gray-800">
        <AudioWaveform />
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <div className="text-xs text-gray-400 mb-2">脚本列表</div>
        <ul className="space-y-2">
          {nodes.map((n, idx) => {
            const active = selectedId === n.id
            const playing = currentTime >= n.start && currentTime < n.end
            return (
              <li key={n.id}>
                <button
                  onClick={() => {
                    jumpToNode(n.id)
                    window.dispatchEvent(new CustomEvent('play-segment', { detail: { id: n.id } }))
                  }}
                  className={twMerge(
                    clsx(
                      'w-full text-left rounded-lg px-3 py-2 border transition cursor-pointer hover:bg-emerald-700/20',
                      active ? 'border-brand-500 bg-brand-500/10' : 'border-gray-800 bg-gray-900',
                      playing ? 'ring-2 ring-brand-400/50' : ''
                    )
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-gray-400">{n.start.toFixed(2)}s - {n.end.toFixed(2)}s</div>
                        <div className="text-[11px] text-gray-500">ID: {n.id}</div>
                      </div>
                      <div className="mt-1 font-medium text-base">{n.en}</div>
                      <div className="text-sm text-gray-400">{n.zh}</div>
                    </div>
                    <img
                      src={n.visualState?.imageUrl ?? `/${n.id}.jpg`}
                      alt={String(n.id)}
                      className="w-16 h-16 object-cover rounded-md border border-gray-800"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'
                      }}
                    />
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}