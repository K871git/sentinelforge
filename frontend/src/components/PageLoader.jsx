import { memo } from 'react'

function Skel({ w, h = 12, br = 3 }) {
  return <span className="sf-skel" style={{ display: 'block', width: w, height: h, borderRadius: br }} />
}

export const StatCardsSkel = memo(function StatCardsSkel({ count = 4 }) {
  return (
    <div className="sec-stat-grid" style={{ marginBottom: 20 }}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="sec-stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <Skel w={72} h={9} />
            <Skel w={30} h={30} br={8} />
          </div>
          <Skel w={56} h={28} br={6} />
        </div>
      ))}
    </div>
  )
})

export const FilterBarSkel = memo(function FilterBarSkel() {
  return (
    <div className="sec-cmd-bar" style={{ marginBottom: 14 }}>
      <Skel w={64} h={22} br={4} />
      {[76, 68, 60, 68, 52].map((w, i) => (
        <Skel key={i} w={w} h={26} br={20} />
      ))}
      <Skel w={80} h={9} br={3} style={{ marginLeft: 'auto' }} />
    </div>
  )
})

// Drop-in replacement inside a <tbody> during loading
export function TableRowsSkel({ rows = 8, cols }) {
  const widths = cols ?? ['30%', '12%', '14%', '28%', '16%']
  return Array.from({ length: rows }, (_, i) => (
    <tr key={i} className="sf-skel-tr">
      {widths.map((w, j) => (
        <td key={j}><Skel w={w} h={12} /></td>
      ))}
    </tr>
  ))
}

// Full-page skeleton: stat cards + filter bar + table rows
export default memo(function PageLoader({ statCards = 4, cols }) {
  return (
    <>
      <StatCardsSkel count={statCards} />
      <FilterBarSkel />
      <div className="sec-table-wrap" style={{ marginTop: 0 }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <TableRowsSkel rows={8} cols={cols} />
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
})
