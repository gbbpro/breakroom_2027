'use client'
import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'

const CATEGORIES = ['Coffee', 'Supplies', 'Sweeteners', 'Tea', 'Creamer']
const CATEGORY_ICONS: Record<string, string> = {
  Coffee: '☕', Supplies: '🍽️', Sweeteners: '🍬', Tea: '🫖', Creamer: '🥛',
}

type InventoryEntry = {
  id: number
  itemId: number
  quantity: number
  item: { id: number; name: string; category: string }
}

type Breakroom = {
  id: number
  name: string
  inventory: InventoryEntry[]
}

export default function BreakroomPage() {
  const params = useParams()
  const id = params.id as string
  const [breakroom, setBreakroom] = useState<Breakroom | null>(null)
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/inventory/breakroom/${id}`)
      .then(r => r.json())
      .then(d => {
        setBreakroom(d)
        const q: Record<number, number> = {}
        d.inventory.forEach((inv: InventoryEntry) => { q[inv.itemId] = inv.quantity })
        setQuantities(q)
        setLoading(false)
      })
  }, [id])

  const handleSave = useCallback(async () => {
    setSaving(true)
    const updates = Object.entries(quantities).map(([itemId, quantity]) => ({
      itemId: parseInt(itemId), quantity,
    }))
    await fetch(`/api/inventory/breakroom/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }, [id, quantities])

  const updateQty = (itemId: number, val: number) => {
    setQuantities(prev => ({ ...prev, [itemId]: Math.max(0, val) }))
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: '#9e9890', fontFamily: 'DM Mono, monospace' }}>
      Loading...
    </div>
  )

  const byCategory = CATEGORIES.map(cat => ({
    category: cat,
    items: breakroom!.inventory.filter(inv => inv.item.category === cat),
  }))

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#f5f0e8', margin: 0 }}>
            {breakroom?.name}
          </h1>
          <p style={{ color: '#9e9890', marginTop: '0.25rem', fontFamily: 'DM Mono, monospace', fontSize: '0.8rem' }}>
            Update inventory counts below
          </p>
        </div>
        <button onClick={handleSave} disabled={saving} style={{
          background: saved ? '#4a8c6a' : '#d4a843',
          color: '#0f0e0c', fontFamily: 'Syne, sans-serif', fontWeight: 700,
          fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase',
          padding: '0.7rem 1.8rem', borderRadius: '8px', border: 'none',
          cursor: saving ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
          opacity: saving ? 0.7 : 1,
        }}>
          {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Changes'}
        </button>
      </div>

      {/* Categories */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {byCategory.map(({ category, items }) => (
          <div key={category} style={{ background: '#1a1916', border: '1px solid #2e2c29', borderRadius: '12px', overflow: 'hidden' }}>
            {/* Category header */}
            <div style={{ padding: '0.85rem 1.25rem', borderBottom: '1px solid #2e2c29', background: '#242220', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1rem' }}>{CATEGORY_ICONS[category]}</span>
              <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9e9890' }}>
                {category}
              </span>
            </div>
            {/* Items */}
            <div>
              {items.map((inv, i) => (
                <div key={inv.itemId} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.85rem 1.25rem',
                  borderBottom: i < items.length - 1 ? '1px solid #2e2c29' : 'none',
                  background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                }}>
                  <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.9rem', color: '#f5f0e8' }}>
                    {inv.item.name}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button onClick={() => updateQty(inv.itemId, (quantities[inv.itemId] || 0) - 1)} style={qtyBtnStyle}>−</button>
                    <input
                      type="number"
                      min="0"
                      value={quantities[inv.itemId] ?? 0}
                      onChange={e => updateQty(inv.itemId, parseInt(e.target.value) || 0)}
                      style={{
                        background: '#0f0e0c', border: '1px solid #3d3b37', color: '#f5f0e8',
                        fontFamily: 'DM Mono, monospace', fontSize: '1rem', textAlign: 'center',
                        padding: '0.35rem', borderRadius: '6px', width: '72px',
                        outline: 'none',
                      }}
                    />
                    <button onClick={() => updateQty(inv.itemId, (quantities[inv.itemId] || 0) + 1)} style={qtyBtnStyle}>+</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom save */}
      <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
        <button onClick={handleSave} disabled={saving} style={{
          background: saved ? '#4a8c6a' : '#d4a843',
          color: '#0f0e0c', fontFamily: 'Syne, sans-serif', fontWeight: 700,
          fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase',
          padding: '0.7rem 1.8rem', borderRadius: '8px', border: 'none',
          cursor: saving ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
        }}>
          {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}

const qtyBtnStyle: React.CSSProperties = {
  background: '#242220', border: '1px solid #3d3b37', color: '#9e9890',
  width: '32px', height: '32px', borderRadius: '6px', cursor: 'pointer',
  fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
  transition: 'all 0.15s', fontFamily: 'DM Mono, monospace',
}
