import { useEffect, useMemo, useRef, useState } from 'react'
import { Stage, Layer, Rect, Image as KonvaImage, Transformer } from 'react-konva'
import useImage from 'use-image'
import { useStore } from '../store/useStore'

export default function VisualStage() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 800, h: 500 })
  const [editing, setEditing] = useState<'start' | 'end'>('start')
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set())
  const [pickedIds, setPickedIds] = useState<string[]>([])
  const [choiceFeedback, setChoiceFeedback] = useState<{ id?: string; ok?: boolean }>({})

  const nodes = useStore((s) => s.timeline.nodes)
  const currentTime = useStore((s) => s.currentTime)
  const updateVisualRect = useStore((s) => s.updateVisualRect)
  const addHotspot = useStore((s) => s.addHotspot)
  const updateHotspotRect = useStore((s) => s.updateHotspotRect)
  const updateHotspotProps = useStore((s) => s.updateHotspotProps)
  const selectHotspot = useStore((s) => s.selectHotspot)
  const selectedHotspotId = useStore((s) => s.selectedHotspotId)
  const setNodeVisualState = useStore((s) => s.setNodeVisualState)
  const previewMode = useStore((s) => s.previewMode)
  const setPlaying = useStore((s) => s.setPlaying)

  const idx = useMemo(() => {
    const i = nodes.findIndex((n) => currentTime >= n.start && currentTime < n.end)
    return i >= 0 ? i : nodes.length - 1
  }, [nodes, currentTime])

  const node = nodes[idx]
  const idNum = node ? Number(node.id) : NaN
  const fallbackUrl = Number.isFinite(idNum) ? `/${idNum}.jpg` : (idx >= 0 ? `/${idx + 1}.jpg` : undefined)
  const imageUrl = node?.visualState?.imageUrl || fallbackUrl
  const [img] = useImage(imageUrl || '', 'anonymous')

  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect
      setSize({ w: r.width, h: r.height })
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!node) return
    if (!node.visualState || !node.visualState.camera) {
      const w = size.w
      const h = size.h
      const s = { x: w * 0.3, y: h * 0.25, width: w * 0.4, height: h * 0.35 }
      const e = { x: w * 0.25, y: h * 0.2, width: w * 0.5, height: h * 0.45 }
      setNodeVisualState(node.id, { imageUrl: imageUrl, camera: { start: s, end: e } })
    }
  }, [node, size.w, size.h, imageUrl, setNodeVisualState])

  const fitImage = () => {
    if (!img) return { x: 0, y: 0, width: size.w, height: size.h }
    const iw = img.width
    const ih = img.height
    const sw = size.w
    const sh = size.h
    const scale = Math.max(sw / iw, sh / ih)
    const w = iw * scale
    const h = ih * scale
    const x = (sw - w) / 2
    const y = (sh - h) / 2
    return { x, y, width: w, height: h }
  }

  const sRect = node?.visualState?.camera?.start
  const eRect = node?.visualState?.camera?.end
  const progress = node ? Math.min(1, Math.max(0, (currentTime - node.start) / (node.end - node.start))) : 0
  const curRect = sRect && eRect ? {
    x: sRect.x + (eRect.x - sRect.x) * progress,
    y: sRect.y + (eRect.y - sRect.y) * progress,
    width: sRect.width + (eRect.width - sRect.width) * progress,
    height: sRect.height + (eRect.height - sRect.height) * progress,
  } : sRect

  const cssTransform = (() => {
    if (!curRect) return 'scale(1) translate(0,0)'
    const s = Math.max(size.w / curRect.width, size.h / curRect.height)
    const tx = ((size.w / 2 - (curRect.x + curRect.width / 2)) / size.w) * 100
    const ty = ((size.h / 2 - (curRect.y + curRect.height / 2)) / size.h) * 100
    return `translate(${tx}%, ${ty}%) scale(${s})`
  })()

  useEffect(() => {
    if (!node) return
    const needPause = node.interaction && node.interaction.type !== 'NONE' && !solvedIds.has(node.id)
    if (needPause && progress >= 0.98) setPlaying(false)
  }, [node, progress, solvedIds, setPlaying])

  return (
    <>
    <div ref={containerRef} className="relative w-full h-[52vh] rounded-xl border border-gray-800 overflow-hidden">
      {previewMode ? (
        <>
          {imageUrl && (
            <div className="absolute inset-0 will-change-transform" style={{ transform: cssTransform, transition: 'transform 180ms linear' }}>
              <img
                src={imageUrl}
                className="w-full h-full object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden' }}
              />
              {node?.visualState?.interactiveHotspots?.map((h) => (
                <div
                  key={h.id}
                  style={{ position: 'absolute', left: h.rect.x, top: h.rect.y, width: h.rect.width, height: h.rect.height, background: 'transparent', cursor: 'pointer' }}
                  onClick={() => {
                    if (h.action === 'showHint') alert(h.content || '提示')
                    else console.log('Play Sound:', h.content)
                  }}
                />
              ))}
            </div>
          )}
          {node?.interaction && node.interaction.type !== 'NONE' && (
            <div className="absolute inset-0 pointer-events-auto">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gray-700">
                <div className="h-full bg-emerald-500" style={{ width: `${progress * 100}%` }} />
              </div>
              {node.interaction.type === 'CHOICE' && (
                <div className="absolute bottom-6 left-0 right-0 mx-auto max-w-3xl grid grid-cols-2 md:grid-cols-4 gap-3 px-6">
                  {(node.interaction.options || []).map((o) => {
                    const state = choiceFeedback.id === o.id ? (choiceFeedback.ok ? 'ring-4 ring-emerald-500' : 'ring-4 ring-rose-600 animate-[shake_300ms]') : ''
                    return (
                      <button
                        key={o.id}
                        className={`rounded-xl px-4 py-3 bg-gray-900/80 text-white hover:bg-gray-800 transition ${state}`}
                        onClick={() => {
                          const ok = !!o.isCorrect
                          setChoiceFeedback({ id: o.id, ok })
                          const sound = ok ? '/ding.mp3' : '/buzz.mp3'
                          const a = new Audio(sound)
                          a.play().catch(() => {})
                          if (ok) {
                            setSolvedIds(new Set([...Array.from(solvedIds), node.id]))
                            setTimeout(() => setPlaying(true), 350)
                          }
                        }}
                      >
                        {o.image ? (
                          <img src={o.image} className="w-full h-24 object-cover rounded-md mb-2" />
                        ) : null}
                        <div className="text-sm font-semibold text-center">{o.text || '选项'}</div>
                      </button>
                    )
                  })}
                </div>
              )}
              {node.interaction.type === 'SENTENCE_BUILD' && (
                <div className="absolute bottom-4 left-0 right-0 px-6">
                  <div className="mb-3 min-h-12 rounded-lg bg-black/40 border border-gray-700 px-3 py-2 flex flex-wrap gap-2">
                    {pickedIds.map((pid) => {
                      const o = (node.interaction?.options || []).find((x) => x.id === pid)
                      if (!o) return null
                      return <span key={pid} className="px-3 py-1 rounded-lg bg-sky-700 text-white">{o.text}</span>
                    })}
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {(node.interaction.options || []).sort(() => Math.random() - 0.5).map((o) => (
                      <button
                        key={o.id}
                        disabled={pickedIds.includes(o.id)}
                        className={`px-3 py-2 rounded-xl ${pickedIds.includes(o.id) ? 'bg-gray-700 text-gray-400' : 'bg-gray-900 text-white'} border border-gray-700`}
                        onClick={() => {
                          const next = [...pickedIds, o.id]
                          setPickedIds(next)
                          const correct = (node.interaction?.correctOrder || [])
                          if (next.length === correct.length) {
                            const ok = next.every((id, i) => id === correct[i])
                            const sound = ok ? '/ding.mp3' : '/buzz.mp3'
                            const a = new Audio(sound); a.play().catch(() => {})
                            if (ok) {
                              setSolvedIds(new Set([...Array.from(solvedIds), node.id]))
                              setTimeout(() => setPlaying(true), 350)
                            } else {
                              setPickedIds([])
                            }
                          }
                        }}
                      >{o.text}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          <div className="absolute bottom-0 left-0 right-0">
            <div className="mx-6 mb-6 rounded-md bg-black/50 text-center px-4 py-3">
              <div className="text-base md:text-lg font-semibold">{node?.zh}</div>
              <div className="text-sm text-gray-300">{node?.en}</div>
            </div>
          </div>
        </>
      ) : (
        <Stage width={size.w} height={size.h}>
          <Layer>
            {img && <KonvaImage image={img} {...fitImage()} />}
            {sRect && (
              <Rect
                name="startRect"
                x={sRect.x}
                y={sRect.y}
                width={sRect.width}
                height={sRect.height}
                stroke={'rgba(16,185,129,0.9)'}
                strokeWidth={2}
                draggable={editing === 'start'}
                onDragEnd={(e) => {
                  const w = e.target.width() * e.target.scaleX()
                  const h = e.target.height() * e.target.scaleY()
                  e.target.scaleX(1)
                  e.target.scaleY(1)
                  updateVisualRect(node.id, 'start', { x: e.target.x(), y: e.target.y(), width: w, height: h })
                }}
                onTransformEnd={(e) => {
                  const w = e.target.width() * e.target.scaleX()
                  const h = e.target.height() * e.target.scaleY()
                  e.target.scaleX(1)
                  e.target.scaleY(1)
                  updateVisualRect(node.id, 'start', { x: e.target.x(), y: e.target.y(), width: w, height: h })
                }}
              />
            )}
            {eRect && (
              <Rect
                name="endRect"
                x={eRect.x}
                y={eRect.y}
                width={eRect.width}
                height={eRect.height}
                stroke={'rgba(239,68,68,0.9)'}
                strokeWidth={2}
                draggable={editing === 'end'}
                onDragEnd={(e) => {
                  const w = e.target.width() * e.target.scaleX()
                  const h = e.target.height() * e.target.scaleY()
                  e.target.scaleX(1)
                  e.target.scaleY(1)
                  updateVisualRect(node.id, 'end', { x: e.target.x(), y: e.target.y(), width: w, height: h })
                }}
                onTransformEnd={(e) => {
                  const w = e.target.width() * e.target.scaleX()
                  const h = e.target.height() * e.target.scaleY()
                  e.target.scaleX(1)
                  e.target.scaleY(1)
                  updateVisualRect(node.id, 'end', { x: e.target.x(), y: e.target.y(), width: w, height: h })
                }}
              />
            )}
            {node?.visualState?.interactiveHotspots?.map((h) => (
              <Rect
                key={h.id}
                name={`hot-${h.id}`}
                x={h.rect.x}
                y={h.rect.y}
                width={h.rect.width}
                height={h.rect.height}
                fill={'rgba(234,179,8,0.25)'}
                stroke={'#facc15'}
                strokeWidth={2}
                draggable
                onClick={() => selectHotspot(h.id)}
                onDragEnd={(e) => {
                  const w = e.target.width() * e.target.scaleX()
                  const h2 = e.target.height() * e.target.scaleY()
                  e.target.scaleX(1)
                  e.target.scaleY(1)
                  updateHotspotRect(node.id, h.id, { x: e.target.x(), y: e.target.y(), width: w, height: h2 })
                }}
                onTransformEnd={(e) => {
                  const w = e.target.width() * e.target.scaleX()
                  const h2 = e.target.height() * e.target.scaleY()
                  e.target.scaleX(1)
                  e.target.scaleY(1)
                  updateHotspotRect(node.id, h.id, { x: e.target.x(), y: e.target.y(), width: w, height: h2 })
                }}
              />
            ))}
            <Transformer
              rotateEnabled={false}
              enabledAnchors={['top-left','top-right','bottom-left','bottom-right']}
              nodes={[]}
              ref={(ref) => {
                if (!ref) return
                const layer = ref.getLayer()
                if (!layer) return
                const startShape = layer.findOne('.startRect')
                const endShape = layer.findOne('.endRect')
                const hotShape = selectedHotspotId ? layer.findOne(`.hot-${selectedHotspotId}`) : null
                const target = hotShape || (editing === 'start' ? startShape : endShape)
                if (target) ref.nodes([target as any])
                else ref.nodes([])
                ref.getLayer()?.batchDraw()
              }}
            />
          </Layer>
        </Stage>
      )}
    </div>
    {!previewMode && (
      <>
      <div className="mt-3 flex items-center gap-3">
        <div className="inline-flex rounded-md border border-gray-700 overflow-hidden">
          <button
            className={`px-3 py-1 ${editing === 'start' ? 'bg-emerald-600 text-white' : 'bg-gray-800 text-gray-300'}`}
            onClick={() => setEditing('start')}
          >
            编辑起始帧
          </button>
          <button
            className={`px-3 py-1 ${editing === 'end' ? 'bg-rose-600 text-white' : 'bg-gray-800 text-gray-300'}`}
            onClick={() => setEditing('end')}
          >
            编辑结束帧
          </button>
        </div>
        <button
          className="px-3 py-1 rounded-md bg-amber-500 text-black"
          onClick={() => node && addHotspot(node.id)}
        >
          添加热区
        </button>
        <div className="inline-flex items-center gap-2">
          <span className="text-gray-300">Game Mode</span>
          <select
            className="bg-gray-800 text-gray-200 rounded px-2 py-1"
            value={node?.interaction?.type || 'NONE'}
            onChange={(e) => node && setInteractionType(node.id, e.target.value as any)}
          >
            <option value="NONE">None</option>
            <option value="CHOICE">Image Choice</option>
            <option value="SENTENCE_BUILD">Sentence Builder</option>
            <option value="FILL_BLANK">Fill Blank</option>
          </select>
        </div>
        {node && selectedHotspotId && (() => {
          const h = (node.visualState?.interactiveHotspots || []).find(x => x.id === selectedHotspotId)
          if (!h) return null
          return (
            <div className="ml-auto flex items-center gap-2 bg-gray-900/70 border border-gray-700 rounded-md p-2">
              <select
                className="bg-gray-800 text-gray-200 rounded px-2 py-1"
                value={h.action}
                onChange={(e) => updateHotspotProps(node.id, h.id, e.target.value === 'playSound' ? 'playSound' : 'showHint', h.content)}
              >
                <option value="playSound">Play Sound</option>
                <option value="showHint">Show Hint</option>
              </select>
              <input
                className="bg-gray-800 text-gray-200 rounded px-2 py-1 w-48"
                value={h.content}
                placeholder={h.action === 'playSound' ? '音效文件名' : '提示文本'}
                onChange={(e) => updateHotspotProps(node.id, h.id, h.action, e.target.value)}
              />
            </div>
          )
        })()}
      </div>
      {node && node.interaction?.type === 'CHOICE' && (
        <div className="mt-3 rounded-md border border-gray-700 p-3">
          <input
            className="w-full bg-gray-800 text-gray-200 rounded px-2 py-1 mb-2"
            placeholder="题目"
            value={node.interaction?.question || ''}
            onChange={(e) => setInteractionQuestion(node.id, e.target.value)}
          />
          <div className="flex flex-col gap-2">
            {(node.interaction?.options || []).map((o) => (
              <div key={o.id} className="flex items-center gap-2">
                <input
                  className="bg-gray-800 text-gray-200 rounded px-2 py-1 w-56"
                  placeholder="选项文本"
                  value={o.text || ''}
                  onChange={(e) => updateInteractionOption(node.id, o.id, { text: e.target.value })}
                />
                <input
                  className="bg-gray-800 text-gray-200 rounded px-2 py-1 w-56"
                  placeholder="图片 URL (可选)"
                  value={o.image || ''}
                  onChange={(e) => updateInteractionOption(node.id, o.id, { image: e.target.value })}
                />
                <label className="inline-flex items-center gap-1 text-gray-300">
                  <input type="radio" checked={!!o.isCorrect} onChange={() => setOptionCorrect(node.id, o.id)} /> 正确
                </label>
                <button className="px-2 py-1 bg-gray-700 rounded" onClick={() => removeInteractionOption(node.id, o.id)}>删除</button>
              </div>
            ))}
            <button className="px-3 py-1 bg-gray-700 rounded w-fit" onClick={() => addInteractionOption(node.id)}>添加选项</button>
          </div>
        </div>
      )}
      {node && node.interaction?.type === 'SENTENCE_BUILD' && (
        <div className="mt-3 rounded-md border border-gray-700 p-3">
          <div className="flex items-center gap-2 mb-2">
            <input
              className="flex-1 bg-gray-800 text-gray-200 rounded px-2 py-1"
              placeholder="输入完整正确句子"
              value={node.interaction?.question || ''}
              onChange={(e) => setInteractionQuestion(node.id, e.target.value)}
            />
            <button className="px-3 py-1 bg-gray-700 rounded" onClick={() => buildSentenceInteraction(node.id, node.interaction?.question || '', [])}>生成</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(node.interaction?.options || []).map((o) => (
              <div key={o.id} className={`px-2 py-1 rounded ${o.isCorrect ? 'bg-sky-700' : 'bg-gray-700'} text-white`}>{o.text}</div>
            ))}
          </div>
        </div>
      )}
      </>
    )}
    </>
  )
}