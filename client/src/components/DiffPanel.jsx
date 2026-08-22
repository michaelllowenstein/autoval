import { useState, useEffect } from 'react'
import * as Diff from 'diff'
import styles from './DiffPanel.module.css'

export default function DiffPanel({ labels }) {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [leftLabel, setLeftLabel] = useState(labels[0] || 'Response A')
  const [rightLabel, setRightLabel] = useState(labels[1] || 'Response B')
  const [diffResult, setDiffResult] = useState(null)
  const [mode, setMode] = useState('words') // words | lines

  function runDiff() {
    if (!left.trim() || !right.trim()) return
    const result = mode === 'words'
      ? Diff.diffWords(left, right)
      : Diff.diffLines(left, right)
    setDiffResult(result)
  }

  // Auto-diff when both are filled
  useEffect(() => {
    if (left.trim() && right.trim()) runDiff()
  }, [left, right, mode])

  const stats = diffResult ? {
    added: diffResult.filter(p => p.added).reduce((a, p) => a + p.value.split(/\s+/).filter(Boolean).length, 0),
    removed: diffResult.filter(p => p.removed).reduce((a, p) => a + p.value.split(/\s+/).filter(Boolean).length, 0),
    unchanged: diffResult.filter(p => !p.added && !p.removed).reduce((a, p) => a + p.value.split(/\s+/).filter(Boolean).length, 0),
  } : null

  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        <div className={styles.labelRow}>
          <select
            className={styles.labelSelect}
            value={leftLabel}
            onChange={e => setLeftLabel(e.target.value)}
          >
            {labels.map(l => <option key={l}>{l}</option>)}
          </select>
          <span className={styles.vs}>vs</span>
          <select
            className={styles.labelSelect}
            value={rightLabel}
            onChange={e => setRightLabel(e.target.value)}
          >
            {labels.map(l => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div className={styles.modeSwitch}>
          <button
            className={`${styles.modeBtn} ${mode === 'words' ? styles.modeBtnActive : ''}`}
            onClick={() => setMode('words')}
          >Word diff</button>
          <button
            className={`${styles.modeBtn} ${mode === 'lines' ? styles.modeBtnActive : ''}`}
            onClick={() => setMode('lines')}
          >Line diff</button>
        </div>
      </div>

      {stats && (
        <div className={styles.stats}>
          <span className={styles.statAdded}>+{stats.added} added</span>
          <span className={styles.statRemoved}>−{stats.removed} removed</span>
          <span className={styles.statUnchanged}>{stats.unchanged} shared</span>
        </div>
      )}

      <div className={styles.pasteGrid}>
        <div className={styles.pasteCol}>
          <div className={styles.colHeader} style={{ color: '#4f8ef7' }}>{leftLabel}</div>
          <textarea
            className={styles.pasteArea}
            placeholder="Paste the response text here..."
            value={left}
            onChange={e => setLeft(e.target.value)}
            rows={12}
          />
        </div>
        <div className={styles.pasteCol}>
          <div className={styles.colHeader} style={{ color: '#3ecf8e' }}>{rightLabel}</div>
          <textarea
            className={styles.pasteArea}
            placeholder="Paste the response text here..."
            value={right}
            onChange={e => setRight(e.target.value)}
            rows={12}
          />
        </div>
      </div>

      {diffResult && (
        <div className={styles.diffOutput}>
          <div className={styles.diffLabel}>Diff view</div>
          <div className={styles.diffText}>
            {diffResult.map((part, i) => (
              <span
                key={i}
                className={
                  part.added ? styles.added
                  : part.removed ? styles.removed
                  : styles.unchanged
                }
              >
                {part.value}
              </span>
            ))}
          </div>
        </div>
      )}

      {!left.trim() && !right.trim() && (
        <div className={styles.placeholder}>
          Paste both responses above — diff renders automatically as you type.
        </div>
      )}
    </div>
  )
}
