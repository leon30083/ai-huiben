import { useEffect, useMemo, useRef, useState } from 'react'
import { Stage, Layer, Rect, Image as KonvaImage } from 'react-konva'
import useImage from 'use-image'
import { useStore } from '../store/useStore'

export default function VisualStage() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 800, h: 500 })

  const nodes = useStore((s) => s.timeline.nodes)
  const currentTime = useStore((s) => s.currentTime)
  const updateVisualRect = useStore((s) => s.updateVisualRect)
  const setNodeVisualState = useStore((s) => s.setNodeVisualState)
  const previewMode = useStore((s) => s.previewMode)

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
    if (!node.visualState) {
      const w = size.w
      const h = size.h
      const s = { x: w * 0.3, y: h * 0.25, width: w * 0.4, height: h * 0.35 }
      const e = { x: w * 0.25, y: h * 0.2, width: w * 0.5, height: h * 0.45 }
      setNodeVisualState(node.id, { imageUrl: imageUrl, startView: s, endView: e })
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

  const sRect = node?.visualState?.startView
  const eRect = node?.visualState?.endView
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

  return (
    <div ref={containerRef} className="relative w-full h-[52vh] rounded-xl border border-gray-800 overflow-hidden">
      {previewMode ? (
        <>
          {imageUrl && (
            <img
              src={imageUrl}
              className="absolute inset-0 w-full h-full object-cover will-change-transform"
              style={{ transform: cssTransform, transition: 'transform 180ms linear' }}
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden' }}
            />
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
                x={sRect.x}
                y={sRect.y}
                width={sRect.width}
                height={sRect.height}
                stroke={'rgba(16,185,129,0.9)'}
                strokeWidth={2}
                draggable
                onDragEnd={(e) => {
                  updateVisualRect(node.id, 'start', { x: e.target.x(), y: e.target.y(), width: sRect.width, height: sRect.height })
                }}
              />
            )}
            {eRect && (
              <Rect
                x={eRect.x}
                y={eRect.y}
                width={eRect.width}
                height={eRect.height}
                stroke={'rgba(239,68,68,0.9)'}
                strokeWidth={2}
                draggable
                onDragEnd={(e) => {
                  updateVisualRect(node.id, 'end', { x: e.target.x(), y: e.target.y(), width: eRect.width, height: eRect.height })
                }}
              />
            )}
          </Layer>
        </Stage>
      )}
    </div>
  )
}