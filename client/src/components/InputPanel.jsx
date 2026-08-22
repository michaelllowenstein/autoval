import styles from './InputPanel.module.css'

export default function InputPanel({
  prompt, setPrompt, responses, addResponse, removeResponse, updateResponse,
  metrics, selectedMetrics, toggleMetric, onRun, status, errorMsg, streamBuffer
}) {
  const isLoading = status === 'loading'

  return (
    <div className={styles.grid}>
      <div className={styles.left}>
        <section className={styles.section}>
          <label className={styles.sectionLabel}>Original prompt</label>
          <textarea
            className={styles.promptArea}
            placeholder="Paste the prompt that was sent to each model..."
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            rows={5}
          />
        </section>

        <section className={styles.section}>
          <label className={styles.sectionLabel}>Evaluation metrics</label>
          <div className={styles.chips}>
            {metrics.map(m => (
              <button
                key={m}
                className={`${styles.chip} ${selectedMetrics.includes(m) ? styles.chipActive : ''}`}
                onClick={() => toggleMetric(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </section>

        <button
          className={styles.runBtn}
          onClick={onRun}
          disabled={isLoading}
        >
          {isLoading ? (
            <><span className={styles.spinner} />Evaluating...</>
          ) : (
            <>Generate evaluation →</>
          )}
        </button>

        {errorMsg && <div className={styles.error}>{errorMsg}</div>}

        {isLoading && streamBuffer && (
          <div className={styles.stream}>
            <div className={styles.streamLabel}>Live output</div>
            <pre className={styles.streamPre}>{streamBuffer}</pre>
          </div>
        )}
      </div>

      <div className={styles.right}>
        <div className={styles.sectionLabel} style={{ marginBottom: '1rem' }}>
          Responses to compare
        </div>
        {responses.map((r, i) => (
          <div key={r.id} className={styles.responseCard}>
            <div className={styles.responseHeader}>
              <span className={styles.responseIndex}>
                {String.fromCharCode(65 + i)}
              </span>
              <input
                className={styles.modelInput}
                placeholder="Model name (e.g. GPT-4o, Claude Sonnet...)"
                value={r.label}
                onChange={e => updateResponse(r.id, 'label', e.target.value)}
              />
              {responses.length > 2 && (
                <button
                  className={styles.removeBtn}
                  onClick={() => removeResponse(r.id)}
                  aria-label="Remove response"
                >✕</button>
              )}
            </div>
            <textarea
              className={styles.responseArea}
              placeholder={`Paste response ${String.fromCharCode(65 + i)} here...`}
              value={r.text}
              onChange={e => updateResponse(r.id, 'text', e.target.value)}
              rows={8}
            />
          </div>
        ))}

        {responses.length < 5 && (
          <button className={styles.addBtn} onClick={addResponse}>
            + Add another response
          </button>
        )}
      </div>
    </div>
  )
}
