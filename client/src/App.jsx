import { useState, lazy, Suspense } from 'react'
import InputPanel from './components/InputPanel.jsx'
const ResultsPanel = lazy(() => import('./components/ResultsPanel.jsx'));
import styles from './App.module.css'
import { apiUrl } from './config/api.js'
import { readSSE } from './lib/sse.js'

const METRICS = [
  'correctness', 'reasoning quality', 'clarity & structure',
  'completeness', 'conciseness', 'tone calibration',
  'instruction adherence', 'hallucination risk', 'safety & hedging'
]

const DEFAULT_RESPONSES = [
  { id: 1, label: '', text: '' },
  { id: 2, label: '', text: '' },
]

export default function App() {
  const [prompt, setPrompt] = useState('')
  const [responses, setResponses] = useState(DEFAULT_RESPONSES)
  const [selectedMetrics, setSelectedMetrics] = useState([
    'correctness', 'reasoning quality', 'clarity & structure', 'completeness'
  ])
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errorMsg, setErrorMsg] = useState('')
  const [streamBuffer, setStreamBuffer] = useState('')
  const [activeView, setActiveView] = useState('input') // input | results

  function addResponse() {
    const nextId = Math.max(...responses.map(r => r.id)) + 1
    setResponses(r => [...r, { id: nextId, label: '', text: '' }])
  }

  function removeResponse(id) {
    setResponses(r => r.filter(x => x.id !== id))
  }

  function updateResponse(id, field, value) {
    setResponses(r => r.map(x => x.id === id ? { ...x, [field]: value } : x))
  }

  function toggleMetric(m) {
    setSelectedMetrics(prev =>
      prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]
    )
  }

  async function runEvaluation() {
    if (!prompt.trim()) { setErrorMsg('Paste the original prompt.'); return }
    const filled = responses.filter(r => r.text.trim())
    if (filled.length < 2) { setErrorMsg('Need at least 2 responses with content.'); return }
    if (selectedMetrics.length === 0) { setErrorMsg('Select at least one metric.'); return }

    setErrorMsg('')
    setStatus('loading')
    setStreamBuffer('')
    setResult(null)

    const payload = {
      prompt: prompt.trim(),
      responses: filled.map((r, i) => ({
        label: r.label.trim() || `Response ${String.fromCharCode(65 + i)}`,
        text: r.text.trim()
      })),
      metrics: selectedMetrics,
    }

    try {
      const res = await fetch(apiUrl('/api/evaluate'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))

        throw new Error(
          body.error || `API returned HTTP ${res.status}`
        )
      }

      const contentType = res.headers.get('content-type') || ''

      if (!contentType.includes('text/event-stream')) {
        throw new Error('Unexpected API response format.')
      }

      let evaluation = null
      let completed = false

      for await (const { event, data } of readSSE(res.body)) {
        switch (event) {
          case 'delta':
            setStreamBuffer(prev => prev + (data.text || ''))
            break

          case 'result':
            evaluation = data.data
            break

          case 'error':
            throw new Error(data.message || 'Evaluation failed.')

          case 'done':
            completed = true
            break

          default:
            break
        }

        if (completed) break
      }

      if (!completed || !evaluation?.scores) {
        throw new Error('Evaluation stream ended unexpectedly.')
      }

      setResult(evaluation)
      setStatus('done')
      setActiveView('results')
    } catch (error) {
      setErrorMsg(error.message || 'Evaluation failed.')
      setStatus('error')
    }

    if (status !== 'done') setStatus('idle')
  }

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo}>
            <span className={styles.logoMark}>⌥</span>
            <span className={styles.logoText}>AutoVal</span>
          </div>
          <nav className={styles.nav}>
            <button
              className={`${styles.navBtn} ${activeView === 'input' ? styles.navActive : ''}`}
              onClick={() => setActiveView('input')}
            >Configure</button>
            <button
              className={`${styles.navBtn} ${activeView === 'results' ? styles.navActive : ''}`}
              onClick={() => setActiveView('results')}
              disabled={!result}
            >Results {result && '✓'}</button>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        {activeView === 'input' && (
          <InputPanel
            prompt={prompt} setPrompt={setPrompt}
            responses={responses}
            addResponse={addResponse}
            removeResponse={removeResponse}
            updateResponse={updateResponse}
            metrics={METRICS}
            selectedMetrics={selectedMetrics}
            toggleMetric={toggleMetric}
            onRun={runEvaluation}
            status={status}
            errorMsg={errorMsg}
            streamBuffer={streamBuffer}
          />
        )}
        {activeView === 'results' && result && (
          <Suspense fallback={<div>Loading evaluation results...</div>}>
            <ResultsPanel result={result} metrics={selectedMetrics} />
          </Suspense>
        )}
      </main>
    </div>
  )
}
