export default function SeverityBadge({ level }) {
  return <span className={`badge badge-${level}`}>{level}</span>
}
