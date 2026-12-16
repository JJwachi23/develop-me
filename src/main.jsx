import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Diagram from './Diagram.jsx'
import WorkshopRoadmap, { workshopPath } from './WorkshopRoadmap.jsx'
import { weeks, phases, coreWeeks, extraWeeks, passScore } from './curriculum.js'
import { workshops } from './workshops.js'
import './styles.css'

const storageKey = 'develop-me:backend-roadmap:v1'
const blank = () => ({ topics: {}, exercises: {}, quizzes: {}, workshops: {} })
const pad = number => String(number).padStart(2, '0')
const topicId = (week, index) => week.id + '-' + index

function readProgress() {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return { data: blank(), available: true }
    const saved = JSON.parse(raw)
    return {
      available: true,
      data: {
        topics: saved?.topics ?? {},
        exercises: saved?.exercises ?? {},
        quizzes: saved?.quizzes ?? {},
        workshops: saved?.workshops ?? {},
      },
    }
  } catch {
    return { data: blank(), available: false }
  }
}

function metrics(group, { topics, exercises, quizzes }) {
  let lessonCount = 0
  let exerciseCount = 0
  let quizCount = 0
  let completeWeeks = 0
  let lessonTotal = 0

  for (const week of group) {
    const completed = week.lessons.filter((_, index) => topics[topicId(week, index)]).length
    const practiced = Boolean(exercises[week.id])
    const passed = (quizzes[week.id]?.best ?? 0) >= passScore
    lessonTotal += week.lessons.length
    lessonCount += completed
    exerciseCount += Number(practiced)
    quizCount += Number(passed)
    completeWeeks += Number(completed === week.lessons.length && practiced && passed)
  }

  return {
    lessonCount, exerciseCount, quizCount, completeWeeks, lessonTotal,
    completed: lessonCount + exerciseCount + quizCount,
    total: lessonTotal + group.length * 2,
  }
}

function weekFromUrl() {
  const match = location.hash.match(/^#week-(\d+)$/)
  return weeks.find(week => week.id === Number(match?.[1]))?.id
}

function ProgressCards({ data }) {
  const core = metrics(coreWeeks, data)
  const extra = metrics(extraWeeks, data)
  const percent = result => Math.floor(result.completed / result.total * 100)

  return (
    <section className="progress-grid" aria-label="ความคืบหน้า">
      <div className="progress-card core-card">
        <div className="progress-title">
          <div>
            <span className="small-label">WEEK 01–12</span>
            <h2>แผนหลัก</h2>
          </div>
          <span className="percent">{percent(core)}<small>%</small></span>
        </div>
        <progress aria-label="ความคืบหน้าแผนหลัก" value={core.completed} max={core.total} />
        <div className="progress-stats">
          <span><b>{core.lessonCount}/{core.lessonTotal}</b> บทเรียน</span>
          <span><b>{core.exerciseCount}/{coreWeeks.length}</b> งานฝึก</span>
          <span><b>{core.quizCount}/{coreWeeks.length}</b> ผ่านแบบทดสอบ</span>
        </div>
      </div>
      <div className="progress-card extra-card">
        <div className="progress-title">
          <div>
            <span className="small-label">WEEK 13–16</span>
            <h2>แผนต่อยอด</h2>
          </div>
          <span className="percent">{percent(extra)}<small>%</small></span>
        </div>
        <progress aria-label="ความคืบหน้าแผนต่อยอด" value={extra.completed} max={extra.total} />
        <div className="progress-stats">
          <span><b>{extra.lessonCount}/{extra.lessonTotal}</b> บทเรียน</span>
          <span><b>{extra.exerciseCount}/{extraWeeks.length}</b> งานฝึก</span>
          <span><b>{extra.quizCount}/{extraWeeks.length}</b> ผ่านแบบทดสอบ</span>
        </div>
      </div>
    </section>
  )
}

function WeekNav({ phase, week, data, selectWeek }) {
  const group = weeks.filter(item => item.id >= phase.first && item.id <= phase.last)
  return (
    <nav className="surface week-nav" aria-label="เลือกสัปดาห์">
      <div className="week-nav-heading">
        <span className="small-label">หลักสูตร</span>
        <h2>{phase.label}</h2>
      </div>
      {group.map(item => {
        const result = metrics([item], data)
        return (
          <a key={item.id} href={'#week-' + pad(item.id)}
            onClick={event => {
              event.preventDefault()
              selectWeek(item.id)
            }}
            aria-current={item.id === week.id ? 'location' : undefined} className="week-link">
            <span className="week-num">{pad(item.id)}</span>
            <span className="week-link-copy">
              <strong>{item.short}</strong>
              <span>{result.completeWeeks ? 'ครบแล้ว' : result.completed + '/' + result.total + ' รายการ'}</span>
            </span>
            {result.completeWeeks > 0 && <span className="complete-mark" aria-hidden="true">✓</span>}
          </a>
        )
      })}
    </nav>
  )
}

function Lessons({ week, data, toggle, openQuiz }) {
  return (
    <div className="panel-body">
      <h3>บทเรียนประจำสัปดาห์</h3>
      <div className="lesson-list">
        {week.lessons.map(([title, explanation], index) => {
          const id = topicId(week, index)
          return (
            <label className="lesson-row" key={id}>
              <input type="checkbox" checked={Boolean(data.topics[id])} onChange={() => toggle('topics', id)} />
              <span>
                <strong>{title}</strong>
                <span className="item-description">{explanation}</span>
              </span>
            </label>
          )
        })}
      </div>
      <h3 className="exercise-heading">งานฝึก · Support Desk</h3>
      <label className="lesson-row exercise-row">
        <input type="checkbox" checked={Boolean(data.exercises[week.id])} onChange={() => toggle('exercises', week.id)} />
        <span>
          <strong>{week.exercise[0]}</strong>
          <span className="item-description">{week.exercise[1]}</span>
        </span>
      </label>
      <button className="primary-button" onClick={openQuiz}>ทำแบบทดสอบ <span aria-hidden="true">→</span></button>
    </div>
  )
}

function Quiz({ week, record, saveQuiz }) {
  const [review, setReview] = useState(Boolean(record))
  const resultRef = useRef(null)
  const focusResult = useRef(false)

  useEffect(() => {
    if (review && focusResult.current) {
      resultRef.current?.focus()
      focusResult.current = false
    }
  }, [review])

  function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const answers = week.quiz.map((_, index) => form.get('q-' + index))
    if (answers.some(answer => answer === null)) return
    saveQuiz(week, answers.map(Number))
    focusResult.current = true
    setReview(true)
  }

  return (
    <div className="panel-body">
      {review && record ? (
        <>
          <div className="quiz-result" ref={resultRef} tabIndex={-1}>
            <h3>{record.latest >= passScore ? 'ผ่านแบบทดสอบ' : 'ทบทวนแล้วลองอีกครั้ง'}</h3>
            <p>ครั้งล่าสุด <strong>{record.latest}/{week.quiz.length}</strong> · ดีที่สุด <strong>{record.best}/{week.quiz.length}</strong></p>
          </div>
          <ol className="answer-list">
            {week.quiz.map(([question, options, correct, why], index) => {
              const right = record.answers[index] === correct
              return (
                <li key={question} className={right ? 'answer-right' : 'answer-wrong'}>
                  <h4>{question}</h4>
                  <p>คำตอบของคุณ: {options[record.answers[index]]}</p>
                  {!right && <p>คำตอบที่ถูก: {options[correct]}</p>}
                  <p>{why}</p>
                </li>
              )
            })}
          </ol>
          <button className="outline-button" onClick={() => setReview(false)}>ทำแบบทดสอบอีกครั้ง</button>
        </>
      ) : (
        <form onSubmit={submit}>
          <h3>แบบทดสอบประจำสัปดาห์</h3>
          <p className="quiz-instructions">ตอบให้ครบ {week.quiz.length} ข้อ ตอบถูกอย่างน้อย {passScore} ข้อจึงผ่าน</p>
          {week.quiz.map(([question, options], index) => (
            <fieldset className="quiz-question" key={question}>
              <legend>{index + 1}. {question}</legend>
              {options.map((option, choice) => (
                <label className="choice" key={option}>
                  <input type="radio" name={'q-' + index} value={choice} required />
                  <span>{option}</span>
                </label>
              ))}
            </fieldset>
          ))}
          <button className="primary-button" type="submit">ตรวจคำตอบ <span aria-hidden="true">→</span></button>
        </form>
      )}
    </div>
  )
}

function App() {
  const [progress, setProgress] = useState(readProgress)
  const { data, available } = progress
  const [weekId, setWeekId] = useState(() => weekFromUrl() ??
    weeks.find(week => !metrics([week], data).completeWeeks)?.id ?? 1)
  const [view, setView] = useState('lessons')
  const [hash, setHash] = useState(() => location.hash)
  const workshopMode = hash === '#workshops' || workshops.some(item => workshopPath(item) === hash)
  const panelHeading = useRef(null)
  const week = weeks.find(item => item.id === weekId)
  const phase = phases.find(item => item.first <= weekId && item.last >= weekId)
  const result = metrics([week], data)
  const relatedWorkshop = workshops.find(item => item.week === weekId)

  useEffect(() => {
    function syncWeek() {
      setHash(location.hash)
      const nextWeek = weekFromUrl()
      if (nextWeek) setWeekId(nextWeek)
      if (!location.hash) setWeekId(1)
      setView('lessons')
    }
    function syncProgress(event) {
      if (event.key === storageKey || event.key === null) setProgress(readProgress())
    }
    window.addEventListener('hashchange', syncWeek)
    window.addEventListener('storage', syncProgress)
    return () => {
      window.removeEventListener('hashchange', syncWeek)
      window.removeEventListener('storage', syncProgress)
    }
  }, [])

  function selectWeek(id) {
    const hash = '#week-' + pad(id)
    if (location.hash !== hash) location.hash = hash
    setWeekId(id)
    setView('lessons')
  }

  function selectPhase(nextPhase) {
    if (nextPhase.id === phase.id) return
    const group = weeks.filter(item => nextPhase.first <= item.id && item.id <= nextPhase.last)
    selectWeek(group.find(item => !metrics([item], data).completeWeeks)?.id ?? nextPhase.first)
  }

  function updateProgress(update) {
    const stored = readProgress()
    const next = update(available && stored.available ? stored.data : data)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setProgress({ data: next, available: true })
    } catch {
      setProgress({ data: next, available: false })
    }
  }

  function toggle(group, key) {
    updateProgress(current => ({
      ...current,
      [group]: { ...current[group], [key]: !current[group][key] },
    }))
  }

  function saveQuiz(selectedWeek, answers) {
    const latest = selectedWeek.quiz.filter((question, index) => question[2] === answers[index]).length
    updateProgress(current => ({
      ...current,
      quizzes: {
        ...current.quizzes,
        [selectedWeek.id]: {
          answers,
          latest,
          best: Math.max(latest, current.quizzes[selectedWeek.id]?.best ?? 0),
        },
      },
    }))
  }

  function openQuiz() {
    setView('quiz')
    panelHeading.current?.focus()
  }

  return (
    <>
      <header className="site-header">
        <div className="layout header-inner flex items-center justify-between gap-3">
          <a className="brand flex items-center gap-3" href="#" aria-label="Backend Roadmap หน้าแรก">
            <span className="brand-mark" aria-hidden="true">↗</span>
            <span>Backend Roadmap</span>
          </a>
          <nav className="site-nav" aria-label="เมนูหลัก">
            <a href={'#week-' + pad(weekId)} aria-current={!workshopMode ? 'page' : undefined}>บทเรียน</a>
            <a href="#workshops" aria-current={workshopMode ? 'page' : undefined}>Workshop</a>
          </nav>
        </div>
      </header>
      {workshopMode ? (
        <WorkshopRoadmap hash={hash} completedChecks={data.workshops} available={available}
          toggleCheck={key => toggle('workshops', key)} />
      ) : <main className="layout">
        <section className="intro">
          <span className="small-label intro-label">สำหรับผู้จบ Software Engineering ใหม่</span>
          <h1>เส้นทางสู่ <em>Backend Developer</em></h1>
          <p>สร้าง Support Desk ตั้งแต่ API และฐานข้อมูล ไปจนถึงรายงาน Data Analysis และฟีเจอร์ AI พร้อมนำไปทำ Portfolio สมัครงานใน 3–4 เดือน</p>
          <ul className="stack">
            <li>TypeScript · NestJS</li>
            <li>PostgreSQL · Prisma</li>
            <li>Python · pandas</li>
            <li>LLM API</li>
          </ul>
        </section>
        <ProgressCards data={data} />
        <p className="save-note" role="status">
          {available ? 'ความคืบหน้าบันทึกในเบราว์เซอร์นี้ · กรอบการฝึก 8–10 ชั่วโมงต่อสัปดาห์' : 'เบราว์เซอร์นี้บันทึกความคืบหน้าข้ามการเปิดหน้าใหม่ไม่ได้'}
        </p>
        <Diagram phaseId={phase.id} selectPhase={selectPhase}
          completedInPhase={item => metrics(weeks.filter(w => w.id >= item.first && w.id <= item.last), data).completeWeeks} />
        <div className="curriculum">
          <WeekNav phase={phase} week={week} data={data} selectWeek={selectWeek} />
          <section className="surface week-panel" aria-labelledby="week-heading">
            <div className="week-heading">
              <div className="week-kicker">
                <span className="small-label">WEEK {pad(week.id)}</span>
                <span>{result.completeWeeks ? '✓ ครบแล้ว' : result.completed + '/' + result.total + ' รายการ'}</span>
              </div>
              <h2 ref={panelHeading} tabIndex={-1} id="week-heading">{week.title}</h2>
              <p>{week.goal}</p>
            </div>
            <div className="view-switch" aria-label="เนื้อหาสัปดาห์นี้">
              <button type="button" aria-pressed={view === 'lessons'} onClick={() => setView('lessons')}>บทเรียนและงานฝึก</button>
              <button type="button" aria-pressed={view === 'quiz'} onClick={() => setView('quiz')}>
                แบบทดสอบ{(data.quizzes[weekId]?.best ?? 0) >= passScore ? ' ✓' : ''}
              </button>
            </div>
            {view === 'lessons'
              ? <Lessons week={week} data={data} toggle={toggle} openQuiz={openQuiz} />
              : <Quiz key={weekId} week={week} record={data.quizzes[weekId]} saveQuiz={saveQuiz} />}
            <footer className="week-footer">
              {weekId > 1 && <button className="outline-button" onClick={() => { selectWeek(weekId - 1); panelHeading.current?.focus() }}>← สัปดาห์ก่อน</button>}
              {relatedWorkshop && <a className="outline-button" href={workshopPath(relatedWorkshop)}>Workshop สัปดาห์นี้</a>}
              {weekId < weeks.length && <button className="outline-button week-next" onClick={() => { selectWeek(weekId + 1); panelHeading.current?.focus() }}>สัปดาห์ถัดไป →</button>}
            </footer>
          </section>
        </div>
      </main>}
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
