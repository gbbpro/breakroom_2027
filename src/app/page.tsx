'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

const CATEGORIES = ['Coffee', 'Supplies', 'Sweeteners', 'Tea', 'Creamer']
const CATEGORY_ICONS: Record<string, string> = {
  Coffee: '☕', Supplies: '🍽️', Sweeteners: '🍬', Tea: '🫖', Creamer: '🥛',
}

type Breakroom = { id: number; name: string }
type ItemTotal = {
  id: number
  name: string
  category: string
  par: number
  total: number
  order: number
  belowPar: boolean
  byBreakroom: { breakroomId: number; breakroomName: string; quantity: number }[]
}

export default function Dashboard() {
  const [data, setData] = useState<ItemTotal[]>([])
  const [breakrooms, setBreakrooms] = useState<Breakroom[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('All')
  const [showBelowPar, setShowBelowPar] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/inventory/totals').then(r => r.json()),
      fetch('/api/breakrooms').then(r => r.json()),
    ]).then(([totals, brs]) => {
      setData(totals)
      setBreakrooms(brs)
      setLoading(false)
    })
  }, [])

  const categories = ['All', ...CATEGORIES]
  const belowParCount = data.filter(i => i.belowPar).length

  let filtered = activeCategory === 'All' ? data : data.filter(i => i.category === activeCategory)
  if (showBelowPar) filtered = filtered.filter(i => i.belowPar)

  return (
    <div style={{ maxWidth: '1500px', margin: '0 auto', padding: '1.25rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.4rem, 4vw, 2rem)', fontWeight: 800, color: '#f5f0e8', margin: 0 }}>
            Inventory <span style={{ color: '#d4a843' }}>Overview</span>
          </h1>
          <p style={{ color: '#9e9890', marginTop: '0.25rem', fontFamily: 'DM Mono, monospace', fontSize: '0.75rem' }}>
            Total counts across all {breakrooms.length} breakrooms
          </p>
        </div>
        {belowParCount > 0 && (
          <button onClick={() => setShowBelowPar(p => !p)} style={{
            background: showBelowPar ? '#8c4a4a' : 'rgba(140,74,74,0.15)',
            color: showBelowPar ? '#f5f0e8' : '#c47a7a',
            border: '1px solid #8c4a4a', borderRadius: '8px',
            fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.75rem',
            letterSpacing: '0.06em', textTransform: 'uppercase',
            padding: '0.5rem 1rem', cursor: 'pointer', transition: 'all 0.15s',
          }}>
            ⚠ {belowParCount} Below Par{showBelowPar ? ' — Show All' : ''}
          </button>
        )}
      </div>

      {/* Quick links */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {breakrooms.map(br => (
          <Link key={br.id} href={`/breakroom/${br.id}`} style={{ textDecoration: 'none' }}>
            <div style={{
              background: '#1a1916', border: '1px solid #3d3b37', borderRadius: '8px',
              padding: '0.5rem 1rem', color: '#f5f0e8',
              fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '0.8rem',
            }}>
              {br.name} →
            </div>
          </Link>
        ))}
      </div>

      {/* Category filter */}
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {categories.map(cat => (
          <button key={cat} onClick={() => setActiveCategory(cat)} style={{
            background: activeCategory === cat ? '#d4a843' : '#1a1916',
            color: activeCategory === cat ? '#0f0e0c' : '#9e9890',
            border: `1px solid ${activeCategory === cat ? '#d4a843' : '#3d3b37'}`,
            borderRadius: '6px', padding: '0.35rem 0.85rem', cursor: 'pointer',
            fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.7rem',
            letterSpacing: '0.06em', textTransform: 'uppercase', transition: 'all 0.15s',
          }}>
            {cat === 'All' ? 'All' : `${CATEGORY_ICONS[cat]} ${cat}`}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ color: '#9e9890', textAlign: 'center', padding: '4rem', fontFamily: 'DM Mono, monospace' }}>
          Loading inventory...
        </div>
      ) : (
        <div style={{ background: '#1a1916', border: '1px solid #2e2c29', borderRadius: '12px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2e2c29' }}>
                <th style={thStyle}>Item</th>
                <th style={thStyle}>Category</th>
                {breakrooms.map(br => (
                  <th key={br.id} style={{ ...thStyle, textAlign: 'center' }}>{br.name}</th>
                ))}
                <th style={{ ...thStyle, textAlign: 'center', color: '#d4a843' }}>Total</th>
                <th style={{ ...thStyle, textAlign: 'center', color: '#9e9890' }}>Par</th>
                <th style={{ ...thStyle, textAlign: 'center', color: '#c47a7a' }}>Order</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, i) => (
                <tr key={item.id} style={{
                  borderBottom: '1px solid #2e2c29',
                  background: item.belowPar
                    ? 'rgba(140,74,74,0.08)'
                    : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                }}>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {item.belowPar && <span style={{ color: '#c47a7a', fontSize: '0.7rem' }}>⚠</span>}
                      {item.name}
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <span style={{
                      fontFamily: 'Syne, sans-serif', fontSize: '0.62rem', fontWeight: 700,
                      letterSpacing: '0.08em', textTransform: 'uppercase',
                      padding: '0.15rem 0.45rem', borderRadius: '4px',
                      background: '#242220', color: '#9e9890',
                    }}>
                      {CATEGORY_ICONS[item.category]} {item.category}
                    </span>
                  </td>
                  {item.byBreakroom.map(br => (
                    <td key={br.breakroomId} style={{ ...tdStyle, textAlign: 'center', color: br.quantity === 0 ? '#5c5a55' : '#f5f0e8' }}>
                      {br.quantity % 1 === 0 ? br.quantity : br.quantity.toFixed(2)}
                    </td>
                  ))}
                  {/* Total */}
                  <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 700, color: item.belowPar ? '#c47a7a' : item.total === 0 ? '#5c5a55' : '#d4a843' }}>
                    {item.total % 1 === 0 ? item.total : item.total.toFixed(2)}
                  </td>
                  {/* Par */}
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#9e9890' }}>
                    {item.par > 0 ? (item.par % 1 === 0 ? item.par : item.par.toFixed(2)) : '—'}
                  </td>
                  {/* Order */}
                  <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 700, color: item.order > 0 ? '#c47a7a' : '#5c5a55' }}>
                    {item.order > 0 ? (item.order % 1 === 0 ? item.order : item.order.toFixed(2)) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const thStyle: React.CSSProperties = {
  padding: '0.75rem 0.85rem', textAlign: 'left',
  fontFamily: 'Syne, sans-serif', fontSize: '0.65rem', fontWeight: 700,
  letterSpacing: '0.08em', textTransform: 'uppercase', color: '#5c5a55',
  whiteSpace: 'nowrap',
}

const tdStyle: React.CSSProperties = {
  padding: '0.65rem 0.85rem',
  fontFamily: 'DM Mono, monospace', fontSize: '0.85rem', color: '#f5f0e8',
  whiteSpace: 'nowrap',
}
