import styles from './ScoreTable.module.css'

function ScoreBar({ score, color }) {
  return (
    <div className={styles.barWrap}>
      <div
        className={styles.bar}
        style={{ width: `${score * 10}%`, background: color }}
      />
      <span className={styles.barScore} style={{ color }}>{score}</span>
    </div>
  )
}

export default function ScoreTable({ scores, metrics, colors }) {
  const labels = Object.keys(scores)

  // Compute averages
  const averages = {}
  labels.forEach(label => {
    const vals = metrics.map(m => scores[label]?.[m]?.score ?? 0)
    averages[label] = (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
  })

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.metricCol}>Metric</th>
            {labels.map((l, i) => (
              <th key={l} style={{ color: colors[i % colors.length] }}>{l}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metrics.map(m => (
            <tr key={m}>
              <td className={styles.metricName}>{m}</td>
              {labels.map((l, i) => {
                const entry = scores[l]?.[m]
                return (
                  <td key={l} className={styles.scoreCell}>
                    {entry ? (
                      <>
                        <ScoreBar score={entry.score} color={colors[i % colors.length]} />
                        <div className={styles.rationale}>{entry.rationale}</div>
                      </>
                    ) : <span className={styles.na}>—</span>}
                  </td>
                )
              })}
            </tr>
          ))}
          <tr className={styles.avgRow}>
            <td className={styles.metricName}>Average</td>
            {labels.map((l, i) => (
              <td key={l} className={styles.scoreCell}>
                <span style={{ color: colors[i % colors.length], fontWeight: 600, fontSize: 15 }}>
                  {averages[l]}
                </span>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
