import { create } from 'zustand'
import Papa from 'papaparse'

export type SyncNode = {
  id: string
  start: number
  end: number
  en: string
  zh: string
  visualState?: {
    imageUrl?: string
    startView: { x: number; y: number; width: number; height: number }
    endView: { x: number; y: number; width: number; height: number }
  }
}

export type Timeline = {
  duration: number
  audioUrl?: string
  nodes: SyncNode[]
}

type Store = {
  timeline: Timeline
  currentTime: number
  playing: boolean
  previewMode: boolean
  selectedNodeId?: string
  setPlaying: (p: boolean) => void
  setCurrentTime: (t: number) => void
  selectNode: (id?: string) => void
  setTimeline: (tl: Timeline) => void
  loadDemoData: () => Promise<void>
  setDuration: (d: number) => void
  updateNodeTime: (id: string, start: number, end: number) => void
  setNodeVisualState: (id: string, vs: NonNullable<SyncNode['visualState']>) => void
  updateVisualRect: (id: string, which: 'start' | 'end', rect: { x: number; y: number; width: number; height: number }) => void
  setPreviewMode: (v: boolean) => void
  exportJSON: () => string
}

const initialTimeline: Timeline = {
  duration: 0,
  audioUrl: '/audio.mp3',
  nodes: []
}

export const useStore = create<Store>((set, get) => ({
  timeline: initialTimeline,
  currentTime: 0,
  playing: false,
  previewMode: false,
  selectedNodeId: 'n1',
  setPlaying: (p) => set({ playing: p }),
  setCurrentTime: (t) => {
    const duration = get().timeline.duration
    const clamped = Math.max(0, Math.min(duration, t))
    set({ currentTime: clamped })
  },
  selectNode: (id) => set({ selectedNodeId: id }),
  setTimeline: (tl) => set({ timeline: tl }),
  loadDemoData: async () => {
    try {
      const res = await fetch('/Elephant Shrew象鼩.csv')
      if (!res.ok) throw new Error('csv not found')
      const buf = await res.arrayBuffer()
      let text = new TextDecoder('utf-8').decode(buf)
      if ((text.match(/\uFFFD/g) || []).length > 0) {
        try {
          text = new TextDecoder('gb18030').decode(buf)
        } catch {}
      }
      const parsed = Papa.parse(text, { header: true, skipEmptyLines: true })
      const allRows = Array.isArray(parsed.data) ? (parsed.data as any[]) : []
      console.log('Total parsed rows:', parsed.data.length)
      const validRows = allRows.filter((row) => {
        const vals = Object.values(row).map((v) => String(v).trim())
        return vals.length >= 3 && vals[1] && vals[2]
      })
      const cleaned = validRows.map((row, idx) => {
        const vals = Object.values(row).map((v) => String(v).trim())
        const id = vals[0] || String(idx + 1)
        return { idx, id, en: vals[1], zh: vals[2] }
      })
      const audioDur = get().timeline.duration
      const count = cleaned.length
      const baseDuration = audioDur > 0 ? audioDur : (count > 0 ? count * 5 : 10)
      const piece = audioDur > 0 && count > 0 ? audioDur / count : 5
      const base = cleaned.length > 0 ? cleaned : [
        { idx: 0, id: '1', en: 'Hi, darling! Look at this tiny little friend.', zh: '嗨，宝贝！快看这个小小的朋友。' },
        { idx: 1, id: '2', en: 'Its name is the elephant shrew.', zh: '它的名字叫作象鼩。' }
      ]
      const nodes: SyncNode[] = base.map((r, i, arr) => ({
        id: String(r.id),
        start: r.idx * piece,
        end: r.idx === arr.length - 1 ? baseDuration : (r.idx + 1) * piece,
        en: r.en,
        zh: r.zh,
        visualState: {
          imageUrl: `/${r.idx + 1}.jpg`,
          startView: { x: 80, y: 60, width: 240, height: 160 },
          endView: { x: 60, y: 40, width: 280, height: 180 }
        }
      }))
      set({ timeline: { duration: baseDuration, audioUrl: '/audio.mp3', nodes }, currentTime: 0 })
    } catch {
      const baseDuration = 10
      const piece = 5
      const nodes: SyncNode[] = [
        { id: '1', start: 0, end: piece, en: 'Hi, darling! Look at this tiny little friend.', zh: '嗨，宝贝！快看这个小小的朋友。', visualState: { imageUrl: '/1.jpg', startView: { x: 80, y: 60, width: 240, height: 160 }, endView: { x: 60, y: 40, width: 280, height: 180 } } },
        { id: '2', start: piece, end: baseDuration, en: 'Its name is the elephant shrew.', zh: '它的名字叫作象鼩。', visualState: { imageUrl: '/2.jpg', startView: { x: 80, y: 60, width: 240, height: 160 }, endView: { x: 60, y: 40, width: 280, height: 180 } } }
      ]
      set({ timeline: { duration: baseDuration, audioUrl: '/audio.mp3', nodes }, currentTime: 0 })
    }
  },
  setDuration: (d) => set((s) => ({ timeline: { ...s.timeline, duration: d } })),
  updateNodeTime: (id, start, end) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => (n.id === id ? { ...n, start, end } : n))
    }
  })),
  setNodeVisualState: (id, vs) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => (n.id === id ? { ...n, visualState: vs } : n))
    }
  })),
  updateVisualRect: (id, which, rect) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== id) return n
        const vs = n.visualState || { startView: rect, endView: rect }
        const next = which === 'start' ? { ...vs, startView: rect } : { ...vs, endView: rect }
        return { ...n, visualState: next }
      })
    }
  })),
  setPreviewMode: (v) => set({ previewMode: v }),
  exportJSON: () => JSON.stringify({ timeline: get().timeline }, null, 2)
}))