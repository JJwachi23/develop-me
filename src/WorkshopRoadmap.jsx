import React, { useState } from 'react'
import { workshops } from './workshops.js'

const checkpoint = (workshop, index) => workshop.id + ':' + index
const weekLabel = week => String(week).padStart(2, '0')

export const workshopPath = workshop => '#workshop-' + workshop.id

export default function WorkshopRoadmap({ hash, completedChecks, available, toggleCheck }) {
  const completed = workshop => workshop.checks.every((_, index) => completedChecks[checkpoint(workshop, index)])
  const [startingWorkshop] = useState(() => workshops.find(workshop => !completed(workshop)) ?? workshops[0])
  const active = workshops.find(workshop => workshopPath(workshop) === hash) ?? startingWorkshop
  const count = workshops.filter(completed).length
  const minutes = active.steps.reduce((sum, [duration]) => sum + duration, 0)

  return (
    <main className="layout">
      <section className="intro">
        <h1><em>Workshop</em> Roadmap</h1>
        <p>ลงมือสร้าง Support Desk ทีละช่วง ตั้งแต่ Ticket API จนถึงโปรเจกต์สำหรับสมัครงาน เปิด Workshop หลังเรียนถึงสัปดาห์ที่ระบุ และติ๊กเกณฑ์เมื่อทดสอบงานของตัวเองผ่าน</p>
      </section>
      <section className="progress-card core-card" aria-labelledby="workshop-progress-title">
        <div className="progress-title">
          <h2 id="workshop-progress-title">Workshop ที่ทำเสร็จ</h2>
          <span className="percent">{count}<small>/{workshops.length}</small></span>
        </div>
        <progress aria-labelledby="workshop-progress-title" value={count} max={workshops.length} />
        <div className="progress-stats" role="status">
          {available ? 'ทำครบทุกเกณฑ์เพื่อนับว่าเสร็จ · บันทึกในเบราว์เซอร์นี้' : 'เบราว์เซอร์นี้บันทึกความคืบหน้าข้ามการเปิดหน้าใหม่ไม่ได้'}
        </div>
      </section>
      <div className="curriculum workshop-curriculum">
        <nav aria-label="เลือก Workshop" className="surface week-nav">
          <div className="week-nav-heading"><h2>Workshop ทั้งหมด</h2></div>
          {workshops.map(workshop => (
            <a className="week-link" key={workshop.id} href={workshopPath(workshop)}
              aria-current={workshop.id === active.id ? 'location' : undefined}>
              <span className="week-num">{weekLabel(workshop.week)}</span>
              <span className="week-link-copy">
                <strong>{workshop.title}</strong>
                <span>{completed(workshop) ? 'ครบแล้ว' : workshop.track}</span>
              </span>
              {completed(workshop) && <span className="complete-mark" aria-hidden="true">✓</span>}
            </a>
          ))}
        </nav>
        <section className="surface week-panel" aria-labelledby="workshop-heading">
          <div className="week-heading workshop-header">
            <div className="week-kicker">
              <span className="small-label">{active.track} · {minutes} นาที</span>
              <a className="workshop-link" href={'#week-' + weekLabel(active.week)}>บทเรียนสัปดาห์ {weekLabel(active.week)} →</a>
            </div>
            <h2 id="workshop-heading">{active.title}</h2>
            <p><strong>ผลงานที่ต้องได้</strong> {active.outcome}</p>
          </div>
          <div className="panel-body workshop-body">
            <h3>สิ่งที่ต้องเตรียม</h3>
            <p className="item-description">{active.setup}</p>
            <h3 className="exercise-heading">ขั้นตอนลงมือทำ</h3>
            <ol className="workshop-steps">
              {active.steps.map(([duration, title, description]) => (
                <li key={title}>
                  <div className="workshop-step-title"><strong>{title}</strong><span>{duration} นาที</span></div>
                  <p className="item-description">{description}</p>
                </li>
              ))}
            </ol>
            <h3 className="exercise-heading">เกณฑ์ตรวจงาน</h3>
            <div className="lesson-list">
              {active.checks.map((label, index) => {
                const key = checkpoint(active, index)
                return (
                  <label className="lesson-row" key={key}>
                    <input type="checkbox" checked={Boolean(completedChecks[key])} onChange={() => toggleCheck(key)} />
                    <span>{label}</span>
                  </label>
                )
              })}
            </div>
            <h3 className="exercise-heading">คำถามทบทวน</h3>
            <p className="item-description">{active.reflection}</p>
          </div>
        </section>
      </div>
    </main>
  )
}
