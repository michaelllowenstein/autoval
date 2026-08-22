import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Legend, Tooltip
} from 'recharts'

export default function ScoreChart({ scores, metrics, colors }) {
  const labels = Object.keys(scores)

  // Build recharts data: one entry per metric
  const data = metrics.map(m => {
    const entry = { metric: m.replace(' & ', ' &\n') }
    labels.forEach(label => {
      entry[label] = scores[label]?.[m]?.score ?? 0
    })
    return entry
  })

  return (
    <ResponsiveContainer width="100%" height={320}>
      <RadarChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
        <PolarGrid stroke="#2a2e38" />
        <PolarAngleAxis
          dataKey="metric"
          tick={{ fill: '#636b82', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
        />
        <Tooltip
          contentStyle={{
            background: '#15171a',
            border: '1px solid #2a2e38',
            borderRadius: 8,
            fontSize: 13,
            color: '#e8eaf0',
          }}
          formatter={(val, name) => [`${val}/10`, name]}
        />
        <Legend
          wrapperStyle={{ fontSize: 12, color: '#9ba3b8', paddingTop: 12 }}
        />
        {labels.map((label, i) => (
          <Radar
            key={label}
            name={label}
            dataKey={label}
            stroke={colors[i % colors.length]}
            fill={colors[i % colors.length]}
            fillOpacity={0.12}
            strokeWidth={2}
          />
        ))}
      </RadarChart>
    </ResponsiveContainer>
  )
}
