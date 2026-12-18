import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import SeverityBadge from './SeverityBadge'

/* ── MITRE ATT&CK inference ─────────────────────────────────────── */
const EVENT_MITRE = {
  malware_detected:      { id: 'T1204',    name: 'User Execution',               tactic: 'Execution'           },
  failed_login:          { id: 'T1110',    name: 'Brute Force',                  tactic: 'Credential Access'   },
  rdp_connection:        { id: 'T1021.001',name: 'Remote Desktop Protocol',      tactic: 'Lateral Movement'    },
  credential_access:     { id: 'T1003',    name: 'OS Credential Dumping',        tactic: 'Credential Access'   },
  powershell_execution:  { id: 'T1059.001',name: 'PowerShell',                   tactic: 'Execution'           },
  registry_modification: { id: 'T1112',    name: 'Modify Registry',              tactic: 'Defense Evasion'     },
  large_data_transfer:   { id: 'T1048',    name: 'Exfiltration Over Alt Protocol', tactic: 'Exfiltration'      },
  suspicious_process:    { id: 'T1055',    name: 'Process Injection',            tactic: 'Defense Evasion'     },
}

const KEYWORD_MITRE = [
  { keys: ['brute force', 'failed login', 'login attempt'], t: { id: 'T1110',    name: 'Brute Force',                     tactic: 'Credential Access'    } },
  { keys: ['lateral movement'],                             t: { id: 'T1021',    name: 'Remote Services',                 tactic: 'Lateral Movement'     } },
  { keys: ['rdp', 'remote desktop'],                        t: { id: 'T1021.001',name: 'Remote Desktop Protocol',         tactic: 'Lateral Movement'     } },
  { keys: ['malware', 'quarantine', 'virus'],               t: { id: 'T1204',    name: 'User Execution',                  tactic: 'Execution'            } },
  { keys: ['exfiltration', 'data transfer', 'outbound'],    t: { id: 'T1048',    name: 'Exfiltration Over Alt Protocol',  tactic: 'Exfiltration'         } },
  { keys: ['powershell', 'script', 'wscript'],              t: { id: 'T1059.001',name: 'PowerShell',                      tactic: 'Execution'            } },
  { keys: ['credential', 'password dump', 'mimikatz'],      t: { id: 'T1003',    name: 'OS Credential Dumping',           tactic: 'Credential Access'    } },
  { keys: ['tor', 'exit node', 'proxy', 'vpn'],             t: { id: 'T1090',    name: 'Proxy',                           tactic: 'Command & Control'    } },
  { keys: ['registry'],                                     t: { id: 'T1112',    name: 'Modify Registry',                 tactic: 'Defense Evasion'      } },
  { keys: ['administrator', 'privilege', 'escalat'],        t: { id: 'T1078',    name: 'Valid Accounts',                  tactic: 'Privilege Escalation' } },
  { keys: ['reconnaissance', 'scan', 'discovery'],          t: { id: 'T1046',    name: 'Network Service Discovery',       tactic: 'Discovery'            } },
]

const TACTIC_COLORS = {
  'Execution':             '#f97316',
  'Credential Access':     '#ef4444',
  'Lateral Movement':      '#a78bfa',
  'Defense Evasion':       '#6366f1',
  'Exfiltration':          '#f59e0b',
  'Command & Control':     '#38bdf8',
  'Persistence':           '#ec4899',
  'Discovery':             '#34d399',
  'Privilege Escalation':  '#fb923c',
}

const SEV_COLOR = {
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#f59e0b',
  low:      '#34d399',
}

function inferMitre(item, type) {
  const result = []
  const lower  = ((type === 'incident' ? item.title : item.event_type) || '').toLowerCase()

  if (type === 'event' && EVENT_MITRE[item.event_type]) result.push(EVENT_MITRE[item.event_type])

  for (const { keys, t } of KEYWORD_MITRE) {
    if (keys.some(k => lower.includes(k))) result.push(t)
  }

  const seen = new Set()
  return result.filter(t => !seen.has(t.id) && seen.add(t.id)).slice(0, 4)
}

function fmt(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

/* ── Component ─────────────────────────────────────────────────── */
export default function ThreatDrawer({ item, type, onClose, onNavigateAI }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (item) requestAnimationFrame(() => setOpen(true))
    else      setOpen(false)
  }, [item])

  const handleClose = () => {
    setOpen(false)
    setTimeout(onClose, 290)
  }

  if (!item) return null

  const isIncident = type === 'incident'
  const isAnalysis = type === 'analysis'

  /* ── Computed per type ─────────────────────────────────────── */
  const title = isIncident
    ? (item.title || 'Untitled Incident')
    : isAnalysis
      ? (item.analysis_type || 'AI Analysis').replace(/_/g, ' ')
      : (item.event_type || '').replace(/_/g, ' ')

  const sevColor = isAnalysis
    ? '#6366f1'
    : (SEV_COLOR[(item.severity || 'low').toLowerCase()] || '#3b82f6')

  const typeTag = isIncident
    ? '🚨  INCIDENT'
    : isAnalysis
      ? '🤖  AI ANALYSIS'
      : '⚡  SECURITY EVENT'

  const techniques  = !isAnalysis ? inferMitre(item, type) : []
  const severity    = !isAnalysis ? (item.severity || 'low').toLowerCase() : null
  const status      = item.status   || null
  const description = item.description || null
  const createdAt   = isIncident ? item.created_at : (item.occured_at || item.created_at)
  const updatedAt   = item.updated_at || null
  const sourceHost  = item.source_host || null
  const ipAddress   = item.ip_address  || null
  const resultText  = isAnalysis ? (item.result_text || null) : null

  const timeline = [
    { label: isAnalysis ? 'Submitted'          : 'Detected',           time: createdAt,              dot: 'default' },
    isAnalysis && status === 'processing'  && { label: 'Processing',         time: updatedAt || createdAt, dot: 'warn'    },
    isAnalysis && status === 'completed'   && { label: 'Analysis Complete',   time: updatedAt || createdAt, dot: 'ok'      },
    isAnalysis && status === 'failed'      && { label: 'Failed',              time: updatedAt || createdAt, dot: 'warn'    },
    !isAnalysis && status === 'investigating' && { label: 'Under Investigation', time: updatedAt || createdAt, dot: 'warn'  },
    !isAnalysis && status === 'resolved'      && { label: 'Resolved',            time: updatedAt || createdAt, dot: 'ok'    },
  ].filter(Boolean)

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        className={`drawer-backdrop${open ? ' open' : ''}`}
        onClick={handleClose}
      />

      {/* Panel */}
      <aside
        className={`threat-drawer${open ? ' open' : ''}`}
        role="dialog"
        aria-label="Threat Details"
      >
        {/* Severity / type color bar */}
        <div className="drawer-sev-bar" style={{ background: sevColor }} />

        {/* ── Header ──────────────────────────────────────────── */}
        <div className="drawer-header">
          <div className="drawer-header-left">
            <span className="drawer-type-tag">{typeTag} · #{item.id}</span>
            <h2 className="drawer-title">{title}</h2>
          </div>
          <button className="drawer-close-btn" onClick={handleClose} aria-label="Close">✕</button>
        </div>

        {/* ── Body ────────────────────────────────────────────── */}
        <div className="drawer-body">

          {/* Meta row */}
          <div className="drawer-meta-row">
            {severity && <SeverityBadge level={severity} />}
            {isAnalysis && status && (
              <span className={`ai-history-status ai-history-status--${status}`}>
                {status === 'completed' ? '✓' : status === 'failed' ? '✗' : '⟳'} {status}
              </span>
            )}
            {!isAnalysis && status && (
              <span className={`inc-status inc-status--${status.toLowerCase()}`}>
                ● {status}
              </span>
            )}
            <span className="drawer-meta-time">🕐 {fmt(createdAt)}</span>
          </div>

          {/* AI result text */}
          {isAnalysis && resultText && (
            <div className="drawer-section">
              <h3 className="drawer-section-title">Analysis Result</h3>
              <div className="drawer-ai-result">{resultText}</div>
            </div>
          )}

          {/* No result yet */}
          {isAnalysis && !resultText && status !== 'completed' && (
            <div className="drawer-section">
              <div className="drawer-notice">
                {status === 'pending'    && '⏳ Analysis is queued — waiting for Ollama to pick it up.'}
                {status === 'processing' && '⟳  Ollama is currently analyzing this threat…'}
                {status === 'failed'     && '✗  Analysis failed. Check Ollama service and retry.'}
                {!status                 && 'ℹ️  No result available yet.'}
              </div>
            </div>
          )}

          {/* Incident description */}
          {description && (
            <div className="drawer-section">
              <h3 className="drawer-section-title">Description</h3>
              <p className="drawer-description">{description}</p>
            </div>
          )}

          {/* IOCs */}
          {!isAnalysis && (sourceHost || ipAddress) && (
            <div className="drawer-section">
              <h3 className="drawer-section-title">Indicators of Compromise</h3>
              <div className="drawer-ioc-list">
                {sourceHost && (
                  <div className="drawer-ioc-row">
                    <span className="drawer-ioc-type">HOST</span>
                    <code className="drawer-ioc-val">{sourceHost}</code>
                    <span className="drawer-ioc-copy" title="Copy to clipboard">⎘</span>
                  </div>
                )}
                {ipAddress && (
                  <div className="drawer-ioc-row">
                    <span className="drawer-ioc-type">IP</span>
                    <code className="drawer-ioc-val">{ipAddress}</code>
                    <span className="drawer-ioc-copy" title="Copy to clipboard">⎘</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MITRE ATT&CK */}
          {techniques.length > 0 && (
            <div className="drawer-section">
              <h3 className="drawer-section-title">MITRE ATT&CK™</h3>
              <div className="drawer-mitre-list">
                {techniques.map(t => (
                  <div key={t.id} className="drawer-mitre-card">
                    <span className="drawer-mitre-id">{t.id}</span>
                    <span className="drawer-mitre-name">{t.name}</span>
                    <span
                      className="drawer-mitre-tactic"
                      style={{ color: TACTIC_COLORS[t.tactic] || '#38bdf8' }}
                    >
                      {t.tactic}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* No MITRE inferred */}
          {!isAnalysis && techniques.length === 0 && (
            <div className="drawer-section">
              <div className="drawer-notice">
                ℹ️ MITRE ATT&CK technique could not be automatically inferred — run AI Analysis for classification.
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="drawer-section">
            <h3 className="drawer-section-title">Timeline</h3>
            <div className="drawer-timeline">
              {timeline.map((step, i) => (
                <div key={i} className="drawer-timeline-item">
                  <span className={`drawer-timeline-dot drawer-timeline-dot--${step.dot}`} />
                  <div>
                    <div className="drawer-timeline-label">{step.label}</div>
                    <div className="drawer-timeline-time">{fmt(step.time)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* ── Footer: Quick Actions ────────────────────────────── */}
        <div className="drawer-footer">
          {isAnalysis ? (
            <button
              className="dash-btn dash-btn--primary"
              onClick={() => { onNavigateAI?.(); handleClose() }}
            >
              🤖 &nbsp;View Full Analysis
            </button>
          ) : (
            <>
              <button
                className="dash-btn dash-btn--primary"
                onClick={() => { onNavigateAI?.(); handleClose() }}
              >
                🤖 &nbsp;AI Analysis
              </button>
              {isIncident && status !== 'investigating' && (
                <button className="dash-btn dash-btn--warning">🔍 &nbsp;Investigate</button>
              )}
              {isIncident && status !== 'resolved' && (
                <button className="dash-btn dash-btn--success">✓ &nbsp;Resolve</button>
              )}
            </>
          )}
          <button className="dash-btn dash-btn--ghost" onClick={handleClose}>Close</button>
        </div>

      </aside>
    </>,
    document.body
  )
}
