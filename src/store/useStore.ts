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
    camera: {
      start: { x: number; y: number; width: number; height: number }
      end: { x: number; y: number; width: number; height: number }
    }
    interactiveHotspots?: {
      id: string
      rect: { x: number; y: number; width: number; height: number }
      action: 'playSound' | 'showHint'
      content: string
    }[]
  }
  interaction?: InteractionData
}

export type InteractionType = 'NONE' | 'CHOICE' | 'SENTENCE_BUILD' | 'FILL_BLANK'

export type InteractionData = {
  type: InteractionType
  question?: string
  options?: { id: string; text?: string; image?: string; isCorrect: boolean }[]
  correctOrder?: string[]
}

export type Timeline = {
  duration: number
  audioUrl?: string
  nodes: SyncNode[]
}

type Store = {
  timeline: Timeline
  currentTime: number
  seekVersion: number
  seekTrigger: number
  playing: boolean
  playbackMode: 'linear' | 'segment'
  previewMode: boolean
  selectedNodeId?: string
  selectedHotspotId?: string
  setPlaying: (p: boolean) => void
  setPlaybackMode: (m: 'linear' | 'segment') => void
  setCurrentTime: (t: number) => void
  selectNode: (id?: string) => void
  jumpToNode: (id: string) => void
  setTimeline: (tl: Timeline) => void
  loadDemoData: () => Promise<void>
  setDuration: (d: number) => void
  updateNodeTime: (id: string, start: number, end: number) => void
  setNodeVisualState: (id: string, vs: NonNullable<SyncNode['visualState']>) => void
  updateVisualRect: (id: string, which: 'start' | 'end', rect: { x: number; y: number; width: number; height: number }) => void
  addHotspot: (id: string) => void
  updateHotspotRect: (nodeId: string, hotspotId: string, rect: { x: number; y: number; width: number; height: number }) => void
  updateHotspotProps: (nodeId: string, hotspotId: string, action: 'playSound' | 'showHint', content: string) => void
  selectHotspot: (id?: string) => void
  setInteractionType: (nodeId: string, type: InteractionType) => void
  setInteractionQuestion: (nodeId: string, q: string) => void
  addInteractionOption: (nodeId: string) => void
  updateInteractionOption: (nodeId: string, optionId: string, patch: { text?: string; image?: string }) => void
  removeInteractionOption: (nodeId: string, optionId: string) => void
  setOptionCorrect: (nodeId: string, optionId: string) => void
  buildSentenceInteraction: (nodeId: string, sentence: string, distractors: string[]) => void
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
  seekVersion: 0,
  seekTrigger: 0,
  playing: false,
  playbackMode: 'linear',
  previewMode: false,
  selectedNodeId: 'n1',
  selectedHotspotId: undefined,
  setPlaying: (p) => set({ playing: p, playbackMode: 'linear' }),
  setPlaybackMode: (m) => set({ playbackMode: m }),
  setCurrentTime: (t) => {
    const duration = get().timeline.duration
    const clamped = Math.max(0, Math.min(duration, t))
    set({ currentTime: clamped })
  },
  selectNode: (id) => set({ selectedNodeId: id }),
  jumpToNode: (id) => set((s) => {
    const n = s.timeline.nodes.find((x) => x.id === id)
    if (!n) return {}
    return { currentTime: n.start, playing: true, selectedNodeId: id, seekTrigger: s.seekTrigger + 1, playbackMode: 'segment' }
  }),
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
          camera: {
            start: { x: 80, y: 60, width: 240, height: 160 },
            end: { x: 60, y: 40, width: 280, height: 180 }
          },
          interactiveHotspots: []
        },
        interaction: { type: 'NONE' }
      }))
      set({ timeline: { duration: baseDuration, audioUrl: '/audio.mp3', nodes }, currentTime: 0 })
    } catch {
      const baseDuration = 10
      const piece = 5
      const nodes: SyncNode[] = [
        { id: '1', start: 0, end: piece, en: 'Hi, darling! Look at this tiny little friend.', zh: '嗨，宝贝！快看这个小小的朋友。', visualState: { imageUrl: '/1.jpg', camera: { start: { x: 80, y: 60, width: 240, height: 160 }, end: { x: 60, y: 40, width: 280, height: 180 } }, interactiveHotspots: [] }, interaction: { type: 'NONE' } },
        { id: '2', start: piece, end: baseDuration, en: 'Its name is the elephant shrew.', zh: '它的名字叫作象鼩。', visualState: { imageUrl: '/2.jpg', camera: { start: { x: 80, y: 60, width: 240, height: 160 }, end: { x: 60, y: 40, width: 280, height: 180 } }, interactiveHotspots: [] }, interaction: { type: 'NONE' } }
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
        const vs = n.visualState || { camera: { start: rect, end: rect } }
        const nextCam = which === 'start' ? { ...vs.camera, start: rect } : { ...vs.camera, end: rect }
        return { ...n, visualState: { ...vs, camera: nextCam } }
      })
    }
  })),
  addHotspot: (id) => set((s) => {
    const newId = `h${Date.now()}`
    return {
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== id) return n
        const vs = n.visualState || { camera: { start: rect0(), end: rect0() } }
        const list = vs.interactiveHotspots || []
        const centerRect = { x:  (800 - 160) / 2, y: (500 - 100) / 2, width:160, height:100 }
        const nextList = [...list, { id: newId, rect: centerRect, action: 'showHint', content: '' }]
        return { ...n, visualState: { ...vs, interactiveHotspots: nextList } }
      })
    },
    selectedHotspotId: newId
  }
  }),
  selectHotspot: (id) => set({ selectedHotspotId: id }),
  updateHotspotRect: (nodeId, hotspotId, rect) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== nodeId) return n
        const vs = n.visualState
        if (!vs) return n
        const list = vs.interactiveHotspots || []
        const nextList = list.map((h) => (h.id === hotspotId ? { ...h, rect } : h))
        return { ...n, visualState: { ...vs, interactiveHotspots: nextList } }
      })
    }
  })),
  updateHotspotProps: (nodeId, hotspotId, action, content) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== nodeId) return n
        const vs = n.visualState
        if (!vs) return n
        const list = vs.interactiveHotspots || []
        const nextList = list.map((h) => (h.id === hotspotId ? { ...h, action, content } : h))
        return { ...n, visualState: { ...vs, interactiveHotspots: nextList } }
      })
    }
  })),
  setInteractionType: (nodeId, type) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => (n.id === nodeId ? { ...n, interaction: { type } } : n))
    }
  })),
  setInteractionQuestion: (nodeId, q) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => (n.id === nodeId ? { ...n, interaction: { ...(n.interaction || { type: 'NONE' }), question: q } } : n))
    }
  })),
  addInteractionOption: (nodeId) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== nodeId) return n
        const inter = n.interaction || { type: 'CHOICE' }
        const list = inter.options || []
        if (list.length >= 4) return n
        const opt = { id: `o${Date.now()}`, text: '', image: '', isCorrect: list.length === 0 }
        return { ...n, interaction: { ...inter, type: 'CHOICE', options: [...list, opt] } }
      })
    }
  })),
  updateInteractionOption: (nodeId, optionId, patch) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== nodeId) return n
        const inter = n.interaction
        if (!inter) return n
        const list = inter.options || []
        const next = list.map((o) => (o.id === optionId ? { ...o, ...patch } : o))
        return { ...n, interaction: { ...inter, options: next } }
      })
    }
  })),
  removeInteractionOption: (nodeId, optionId) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== nodeId) return n
        const inter = n.interaction
        if (!inter) return n
        const list = (inter.options || []).filter((o) => o.id !== optionId)
        return { ...n, interaction: { ...inter, options: list } }
      })
    }
  })),
  setOptionCorrect: (nodeId, optionId) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== nodeId) return n
        const inter = n.interaction
        if (!inter) return n
        const list = (inter.options || []).map((o) => ({ ...o, isCorrect: o.id === optionId }))
        return { ...n, interaction: { ...inter, options: list } }
      })
    }
  })),
  buildSentenceInteraction: (nodeId, sentence, distractors) => set((s) => ({
    timeline: {
      ...s.timeline,
      nodes: s.timeline.nodes.map((n) => {
        if (n.id !== nodeId) return n
        const tokens = sentence.split(/\s+/).filter(Boolean)
        const opts = tokens.map((t, i) => ({ id: `w${i + 1}`, text: t, isCorrect: true }))
        const dis = (distractors || []).filter(Boolean).map((t, i) => ({ id: `d${i + 1}`, text: t, isCorrect: false }))
        const correctOrder = opts.map((o) => o.id)
        return { ...n, interaction: { type: 'SENTENCE_BUILD', question: sentence, options: [...opts, ...dis], correctOrder } }
      })
    }
  })),
  setPreviewMode: (v) => set({ previewMode: v }),
  exportJSON: () => JSON.stringify({ timeline: get().timeline }, null, 2)
}))

function rect0() { return { x: 0, y: 0, width: 100, height: 60 } }