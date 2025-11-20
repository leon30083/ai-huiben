import { useMemo } from 'react'
import { useStore } from '../store/useStore'
import VisualStage from './VisualStage'

export default function VisualStagePanel() {
  const nodes = useStore((s) => s.timeline.nodes)
  const currentTime = useStore((s) => s.currentTime)
  const activeNode = useMemo(() => nodes.find(n => currentTime >= n.start && currentTime < n.end) ?? nodes[nodes.length - 1], [nodes, currentTime])

  return (
    <div className="panel h-full flex flex-col">
      <div className="p-4">
        <VisualStage />
      </div>
      <div className="px-6 pb-6">
        <div className="text-center space-y-1">
          <div className="text-2xl md:text-3xl font-semibold">{activeNode?.zh}</div>
          <div className="text-base md:text-lg text-gray-300">{activeNode?.en}</div>
          <div className="text-xs text-gray-500">当前时间：{currentTime.toFixed(2)}s</div>
        </div>
      </div>
    </div>
  )
}