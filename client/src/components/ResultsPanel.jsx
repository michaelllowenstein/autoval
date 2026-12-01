import { useState } from 'react'
const ScoreChart = lazy(() => import('./ScoreChart.jsx'));
const NarrativePanel = lazy(() => import('./NarrativePanel.jsx'));
const DiffPanel = lazy(() => import('./DiffPanel.jsx'));
import styles from './ResultsPanel.module.css'

const VIEWS = ['overview', 'narrative', 'diff']

export default function ResultsPanel({ result, metrics }) {
  const [view, setView] = useState('overview')
  const labels = Object.keys(result.scores || {})

  const COLORS = ['#4f8ef7', '#3ecf8e', '#f59e0b', '#a78bfa', '#ef4444']

  return (
    <div className={styles.wrap}>
      <div className={styles.topBar}>
        <div className={styles.winner}>
          <span className={styles.winnerLabel}>Top-ranked</span>
          <span className={styles.winnerName}>{result.winner}</span>
        </div>
        <div className={styles.tabs}>
          {VIEWS.map(v => (
            <button
              key={v}
              className={`${styles.tab} ${view === v ? styles.tabActive : ''}`}
              onClick={() => setView(v)}
            >
              {v === 'overview' ? 'Scores & Charts' : v === 'narrative' ? 'Analysis' : 'Side-by-side diff'}
            </button>
          ))}
        </div>
      </div>

      {view === 'overview' && (
        <div className={styles.overviewGrid}>
          <div className={styles.chartCard}>
            <div className={styles.cardLabel}>Radar — metric profile</div>
            <Suspense fallback={<p>Loading chart...</p>}>
              <ScoreChart scores={result.scores} metrics={metrics} colors={COLORS} />
            </Suspense>
          </div>
          <div className={styles.tableCard}>
            <div className={styles.cardLabel}>Score breakdown</div>
            <ScoreTable scores={result.scores} metrics={metrics} colors={COLORS} />
          </div>
          <div className={styles.verdictCard}>
            <div className={styles.cardLabel}>Comparison</div>
            <p className={styles.verdictText}>{result.comparison}</p>
          </div>
          <div className={styles.verdictCard}>
            <div className={styles.cardLabel}>Verdict</div>
            <p className={styles.verdictText}>{result.verdict}</p>
          </div>
        </div>
      )}

      {view === 'narrative' && (
        <Suspense fallback={<p>Loading panel...</p>}>
          <NarrativePanel narrative={result.narrative} labels={labels} colors={COLORS} />
        </Suspense>
      )}

      {view === 'diff' && (
        <Suspense fallback={<p>Loading panel...</p>}>
          <DiffPanel labels={labels} />
        </Suspense>
      )}
    </div>
  )
}
