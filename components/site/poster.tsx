import { FILL, type HomeProject } from '@/lib/fill'
import type { Project } from '@/lib/types'

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG')}`
const SHELF = 'M5 7h6v24H5zM13 11h6v20h-6zM21 5h6v26h-6zM29 12h6v19h-6zM2 33h36v3H2z'
export const Icon = ({ d, className }: { d: string; className?: string }) => <svg viewBox="0 0 40 40" className={className} aria-hidden="true"><path fillRule="evenodd" d={d || SHELF} /></svg>

function Shelf({ f, label }: { f: number; label: string }) {
  const w = [17, 12, 21, 14, 18, 11, 16, 22, 13, 19, 15, 12, 20, 14, 17], h = [118, 96, 130, 104, 124, 90, 112, 134, 100, 120, 108, 94, 128, 102, 116], col = ['#a3173c', '#0d2b3a', '#f6c650', '#1d6a4b', '#e9713b'], n = Math.round(f * 30)
  const books = [0, 1].flatMap((row) => { let p = 6; return w.map((b, i) => { const x = p, H = h[(i * 4 + row * 7) % 15] * 0.62, y = (row ? 178 : 86) - H; p += b + 3; return { x, y, b, H, on: row * 15 + i < n, c: col[(i * 3 + row) % 5] } }) })
  return <svg viewBox="0 0 302 187" role="img" aria-label={label}>
    {books.map((k, i) => k.on ? <g key={i}><rect x={k.x} y={k.y} width={k.b} height={k.H} rx="1.5" fill={k.c} /><rect x={k.x + 3} y={k.y + 9} width={k.b - 6} height="3" fill="#fff" opacity=".75" /></g> : <rect key={i} x={k.x + 1} y={k.y + 1} width={k.b - 2} height={k.H - 2} rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="4 4" opacity=".5" />)}
    {[86, 178].map((y) => <rect key={y} x="0" y={y} width="302" height="7" fill="currentColor" />)}</svg>
}

/** The picture that fills up. Up to 50 shapes stand for the full goal, so any size of project reads at a glance. */
export function Fills({ p, lit }: { p: HomeProject; lit?: string }) {
  const f = Math.min(1, p.have / (p.goal || 1)), label = `${p.have} of ${p.goal} ${p.unit}`
  if (p.kind === 'photo') return <img src={p.photo || '/images/site/class.jpg'} alt="" />
  if (p.kind === 'naira') return <div className="bar" role="img" aria-label={`${Math.round(f * 100)} percent`}><i style={{ width: `${f * 100}%` }} /></div>
  if (p.kind === 'books') return <Shelf f={f} label={label} />
  const t = Math.min(50, p.goal || 50), on = f > 0 ? Math.max(1, Math.round(f * t)) : 0, n = t < 4 ? 3 : t < 9 ? 4 : t < 19 ? 6 : t < 33 ? 8 : 10
  return <div className="rows" style={{ gridTemplateColumns: `repeat(${n},1fr)`, ...(lit ? ({ '--lit': lit } as object) : {}) }} role="img" aria-label={label}>
    {Array.from({ length: t }, (_, i) => p.kind === 'own' && p.photo ? <img key={i} src={p.photo} alt="" className={i < on ? 'lit' : ''} /> : <Icon key={i} d={FILL[p.kind][3]} className={i < on ? 'lit' : ''} />)}</div>
}
export const gotten = (p: HomeProject) => p.kind === 'photo' ? '' : p.kind === 'naira' ? `${naira(p.have)} of ${naira(p.goal)}` : `${p.have.toLocaleString()} of ${p.goal.toLocaleString()} ${p.unit}`
export function PosterCard({ p, onPick }: { p: HomeProject; onPick?: (id: string) => void }) {
  return <article className={`poster c-${p.color}`}>{p.kind === 'naira' ? <>{p.photo && <div className="pic"><img src={p.photo} alt="" loading="lazy" /></div>}<div className="only"><Fills p={p} /></div></> : <div className="pic"><Fills p={p} /></div>}<h3>{p.title || 'Project name'}</h3><p>{p.line || 'One sentence about it.'}</p><p className="got">{gotten(p)}</p>
    {onPick && <button className="btn" type="button" onClick={() => onPick(p.id)}>Stand behind this</button>}</article>
}

/** Shortens a description without cutting a word in half. */
const brief = (t: string, n = 130) => t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '')}…`

/** The poster of any project, including one that never had its poster set up. */
export function posterOf(p: Project): HomeProject {
  const s = p.poster, kind = s && s.kind in FILL ? s.kind : 'naira', goal = kind === 'naira' ? p.fundingGoal || 0 : Math.max(1, s?.count || 1)
  return { id: p.id, title: p.title, line: s?.line || brief(p.description || ''), kind, unit: s?.unit || FILL[kind][2], goal, have: kind === 'naira' ? p.currentFunding || 0 : p.fundingGoal ? Math.min(goal, Math.floor(((p.currentFunding || 0) / p.fundingGoal) * goal + 1e-9)) : 0, color: s?.color || 'teal', photo: s?.photo || p.imageUrl || null, event: null }
}
