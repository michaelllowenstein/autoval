import styles from './NarrativePanel.module.css'

export default function NarrativePanel({ narrative, labels, colors }) {
  return (
    <div className={styles.wrap}>
      {labels.map((label, i) => (
        <div key={label} className={styles.card}>
          <div className={styles.cardHeader}>
            <span
              className={styles.badge}
              style={{ color: colors[i % colors.length], borderColor: `${colors[i % colors.length]}33`, background: `${colors[i % colors.length]}11` }}
            >
              {label}
            </span>
          </div>
          <div className={styles.text}>
            {narrative?.[label] || 'No narrative available.'}
          </div>
        </div>
      ))}
    </div>
  )
}
