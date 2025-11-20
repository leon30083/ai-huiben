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
  const seekTrigger = useStore((s) => s.seekTrigger)
  const externalTime = useStore((s) => s.currentTime)
  const getState = useStore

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
      try {
        const ctx = (ws as any).getAudioContext?.()
        if (ctx && ctx.state === 'suspended') ctx.resume()
      } catch {}
      ws.setVolume(1)
    })
    ws.on('timeupdate', (t) => {
      setCurrentTime(t)
      const s = getState.getState()
      if (s.playbackMode === 'segment' && s.selectedNodeId) {
        const node = s.timeline.nodes.find((n) => n.id === s.selectedNodeId)
        if (node && t >= node.end - 0.01) {
          ws.pause()
          setPlaying(false)
        }
      }
    })
    ws.on('audioprocess', () => {
      const s = getState.getState()
      if (s.playbackMode === 'segment' && s.selectedNodeId) {
        const node = s.timeline.nodes.find((n) => n.id === s.selectedNodeId)
        const ct = ws.getCurrentTime()
        if (node && ct >= node.end) {
          ws.pause()
          setPlaying(false)
        }
      }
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
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ id: string }>
      const ws = wsRef.current
      if (!ws) return
      const s = getState.getState()
      const node = s.timeline.nodes.find((n) => n.id === ce.detail.id)
      if (!node) return
      try {
        const ctx = (ws as any).getAudioContext?.()
        if (ctx && ctx.state === 'suspended') ctx.resume()
      } catch {}
      const regions = regionsRef.current
      const r = regions?.getRegions().find((rg: any) => rg.id === node.id)
      if (r && typeof r.play === 'function') r.play()
      else { ws.stop(); ws.play(node.start, node.end) }
    }
    window.addEventListener('play-segment', handler as EventListener)
    return () => window.removeEventListener('play-segment', handler as EventListener)
  }, [])

  useEffect(() => {
    const ws = wsRef.current
    if (!ws) return
    const s = getState.getState()
    if (s.playbackMode === 'segment') return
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

  // external seek effect: trigger only via seekTrigger to avoid loops
  useEffect(() => {
    const ws = wsRef.current
    if (!ws) return
    const s = getState.getState()
    const node = s.selectedNodeId ? s.timeline.nodes.find((n) => n.id === s.selectedNodeId) : undefined
    if (s.playbackMode === 'segment' && node) {
      const regions = regionsRef.current
      const r = regions?.getRegions().find((rg: any) => rg.id === node.id)
      try {
        const ctx = (ws as any).getAudioContext?.()
        if (ctx && ctx.state === 'suspended') ctx.resume()
      } catch {}
      if (r && typeof r.play === 'function') r.play()
      else { ws.stop(); ws.play(node.start, node.end) }
    } else {
      ws.pause()
      ws.setTime(externalTime)
      if (s.playing) ws.play()
    }
  }, [seekTrigger])
}