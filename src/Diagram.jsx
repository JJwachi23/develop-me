import React, { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { phases } from './curriculum.js'

const width = 1100
const height = 113
const nodeWidth = 168
const centerY = 55
const positions = phases.map((phase, index) => ({
  ...phase,
  center: 100 + index * 225,
}))

export default function Diagram({ phaseId, selectPhase, completedInPhase }) {
  const [preview, setPreview] = useState(null)
  const reducedMotion = useReducedMotion()
  const active = preview === null ? phaseId : phases[preview].id
  const activePhase = phases.find(phase => phase.id === active)
  const activeNode = useRef(null)
  const canvasScroll = useRef(null)
  const playing = preview !== null

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setPreview(index => index === null ? null : (index + 1) % phases.length)
    }, 3200)
    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    const node = activeNode.current
    const canvas = canvasScroll.current
    if (!node || !canvas) return
    const nodeBox = node.getBoundingClientRect()
    const canvasBox = canvas.getBoundingClientRect()
    if (nodeBox.left >= canvasBox.left && nodeBox.right <= canvasBox.right) return
    const offset = (nodeBox.left + nodeBox.right - canvasBox.left - canvasBox.right) / 2
    canvas.scrollLeft += offset
  }, [active])

  useEffect(() => {
    setPreview(null)
  }, [phaseId])

  function togglePreview() {
    setPreview(playing ? null : phases.findIndex(phase => phase.id === phaseId))
  }

  return (
    <section className="surface diagram" aria-labelledby="path-heading">
      <div className="section-heading flex items-center justify-between gap-4">
        <div>
          <h2 id="path-heading">เส้นทางการเรียน</h2>
          <p>เลือกช่วงเพื่อเปิดบทเรียนของช่วงนั้น</p>
        </div>
        <button className="outline-button preview-button" onClick={togglePreview} aria-pressed={playing}>
          <span aria-hidden="true">{playing ? 'Ⅱ' : '▷'}</span>
          {playing ? 'หยุดภาพรวม' : 'เล่นภาพรวม'}
        </button>
      </div>
      <div className="canvas-scroll" ref={canvasScroll} onFocusCapture={event => {
        if (event.target.matches('.phase-node')) setPreview(null)
      }}>
        <div className="phase-canvas" style={{ aspectRatio: width + '/' + height }}>
          <svg className="phase-svg" viewBox={'0 0 ' + width + ' ' + height} aria-hidden="true" fill="none">
            <defs>
              {phases.slice(0, -1).map(phase => (
                <marker key={phase.id} id={'arrow-' + phase.id} viewBox="0 0 9 9"
                  refX="7" refY="4.5" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M1 1 L7 4.5 L1 8" stroke={phase.color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                </marker>
              ))}
            </defs>
            {positions.slice(0, -1).map((phase, index) => {
              const from = phase.center + nodeWidth / 2 + 7
              const to = positions[index + 1].center - nodeWidth / 2 - 8
              const route = 'M ' + from + ' ' + centerY + ' H ' + to
              return (
                <g key={phase.id}>
                  <path d={route} stroke={phase.color} strokeWidth="1.5" className="flow-dash"
                    markerEnd={'url(#arrow-' + phase.id + ')'} />
                  {!reducedMotion && (
                    <circle r="2.5" fill={phase.color}>
                      <animateMotion dur="2.7s" begin={index * 0.24 + 's'} repeatCount="indefinite" path={route} />
                    </circle>
                  )}
                </g>
              )
            })}
          </svg>
          {positions.map(phase => (
            <motion.button key={phase.id} type="button" className="phase-node"
              ref={phase.id === active ? activeNode : null}
              style={{ left: phase.center / width * 100 + '%', width: nodeWidth / width * 100 + '%', '--phase': phase.color }}
              whileHover={reducedMotion ? undefined : { y: -2 }}
              transition={{ duration: 0.18 }}
              aria-pressed={phase.id === active}
              onClick={() => {
                setPreview(null)
                selectPhase(phase)
              }}>
              <span className="phase-range">W{String(phase.first).padStart(2, '0')}–{String(phase.last).padStart(2, '0')}</span>
              <strong>{phase.label}</strong>
              <span className="phase-subtitle">{phase.subtitle}</span>
              <span className="phase-completion">{completedInPhase(phase)}/{phase.last - phase.first + 1} สัปดาห์</span>
            </motion.button>
          ))}
        </div>
      </div>
      <div className="diagram-preview" style={{ '--phase': activePhase.color }}>
        <motion.div className="diagram-summary" key={activePhase.id}
          initial={reducedMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
          <span className="phase-dot" aria-hidden="true" />
          <div>
            <h3>{activePhase.label}</h3>
            <p>{activePhase.summary}</p>
          </div>
        </motion.div>
        <details className="code-example" key={activePhase.id + '-code'}>
          <summary>{activePhase.codeLabel}</summary>
          <pre><code>{activePhase.code}</code></pre>
        </details>
      </div>
    </section>
  )
}
