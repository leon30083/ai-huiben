import { useEffect, useRef } from 'react'
import WaveSurfer from 'wavesurfer.js'
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js'
import { useStore } from '../store/useStore'

export default function AudioWaveform() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const wsRef = useRef<WaveSurfer | null>(null)
  const regionsRef = useRef<ReturnType<typeof RegionsPlugin.create> | null>(null)

  const audioUrl = useStore((s) => s.timeline.audioUrl)
  const nodes = useStore((s) => s.timeline.nodes)
  const selectedId = useStore((s) => s.selectedNodeId)
  const selectNode = useStore((s) => s.selectNode)
  const setCurrentTime = useStore((s) => s.setCurrentTime)
  const setPlaying = useStore((s) => s.setPlaying)
  const playing = useStore((s) => s.playing)
  const setDuration = useStore((s) => s.setDuration)
  const updateNodeTime = useStore((s) => s.updateNodeTime)

  useEffect(() => {
    if (!containerRef.current) return
    const ws = WaveSurfer.create({
      container: containerRef.current,
      height: 96,
      waveColor: '#475569',
      progressColor: '#206fff',
      cursorColor: '#93c5fd',
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      interact: true
    })
    wsRef.current = ws
    const regions = ws.registerPlugin(RegionsPlugin.create())
    regionsRef.current = regions

    ws.load(audioUrl || '/audio.mp3')
    ws.on('ready', () => {
      setDuration(ws.getDuration())
    })
    ws.on('timeupdate', (t) => {
      setCurrentTime(t)
    })

    regions.on('region-clicked', (region) => {
      selectNode(region.id)
      ws.setTime(region.start)
      setPlaying(true)
      ws.play()
    })
    regions.on('region-updated', (region) => {
      updateNodeTime(region.id, region.start, region.end)
    })

    return () => {
      ws.destroy()
      wsRef.current = null
      regionsRef.current = null
    }
  }, [])

  useEffect(() => {
    const ws = wsRef.current
    if (!ws) return
    if (playing) ws.play()
    else ws.pause()
  }, [playing])

  useEffect(() => {
    const regions = regionsRef.current
    const ws = wsRef.current
    if (!regions || !ws) return
    regions.getRegions().forEach((r: any) => {
      if (r && typeof r.remove === 'function') r.remove()
    })
    nodes.forEach((n) => {
      const color = selectedId === n.id ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.2)'
      regions.addRegion({ id: n.id, start: n.start, end: n.end, drag: true, resize: true, color })
    })
  }, [nodes, selectedId])

  return <div ref={containerRef} className="rounded-lg border border-gray-800" />
}