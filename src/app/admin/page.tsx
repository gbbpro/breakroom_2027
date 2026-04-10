'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

type Breakroom = { id: number; name: string }
type Item = { id: number; name: string; category: string }

const DEFAULT_CATEGORIES = ['Coffee', 'Supplies', 'Sweeteners', 'Tea', 'Creamer']
const CATEGORY_ICONS: Record<string, string> = {
  Coffee: '☕', Supplies: '🍽️', Sweeteners: '🍬', Tea: '🫖', Creamer: '🥛',
}

export default function AdminPage() {
  const [breakrooms, setBreakrooms] = useState<Breakroom[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [editing, setEditing] = useState<Record<number, string>>({})
  const [savingBr, setSavingBr] = useState<number | null>(null)
  const [savedBr, setSavedBr] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'breakrooms' | 'items'>('breakrooms')

  // New item form
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [customCategory, setCustomCategory] = useState('')
  const [selectedBreakrooms, setSelectedBreakrooms] = useState<number[]>([])
  const [addingItem, setAddingItem] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/breakrooms').then(r => r.json()),
      fetch('/api/admin/items').then(r => r.json()),
    ]).then(([brs, its]) => {
      setBreakrooms(brs)
      setItems(its)
      const names: Record<number, string> = {}
      brs.forEach((br: Breakroom) => { names[br.id] = br.name })
      setEditing(names)
      setSelectedBreakrooms(brs.map((br: Breakroom) => br.id))
      setLoading(false)
    })
  }, [])

  const handleSaveBr = async (id: number) => {
    const name = editing[id]?.trim()
    if (!name) return
    setSavingBr(id)
    const res = await fetch('/api/admin/breakrooms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name }),
    })
    if (res.ok) {
      const updated = await res.json()
      setBreakrooms(prev => prev.map(br => br.id === id ? updated : br))
      setSavedBr(id)
      setTimeout(() => setSavedBr(null), 2000)
    }
    setSavingBr(null)
  }

  const handleAddItem = async () => {
    const name = newName.trim()
    const category = (newCategory === '__custom__' ? customCategory : newCategory).trim()
    if (!name || !category || selectedBreakrooms.length === 0) return
    setAddingItem(true)
    const res = await fetch('/api/admin/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, category, breakroomIds: selectedBreakrooms }),
    })
    if (res.ok) {
      const item = await res.json()
      setItems(prev => [...prev, item].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)))
      setNewName('')
      setNewCategory('')
      setCustomCategory('')
    }
    setAddingItem(false)
  }

  const handleDeleteItem = async (id: number) => {
    setDeletingId(id)
    await fetch('/api/admin/items', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setItems(prev => prev.filter(i => i.id !== id))
    setDeletingId(null)
    setConfirmDelete(null)
  }

  const toggleBreakroom = (id: number) => {
    setSelectedBreakrooms(prev =>
      prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id]
    )
  }

  const allCategories = [...new Set([...DEFAULT_CATEGORIES, ...items.map(i => i.category)])]
  const groupedItems = allCategories
    .map(cat => ({ category: cat, items: items.filter(i => i.category === cat) }))
    .filter(g => g.items.length > 0)

  const tabStyle = (active: boolean): React.CSSProperties => ({
    fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.8rem',
    letterSpacing: '0.06em', textTransform: 'uppercase',
    padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none',
    cursor: 'pointer', transition: 'all 0.15s',
    background: active ? '#d4a843' : 'transparent',
    color: active ? '#0f0e0c' : '#9e9890',
  })

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <Link href="/" style={{ color: '#9e9890', textDecoration: 'none', fontFamily: 'DM Mono, monospace', fontSize: '0.8rem' }}>
          ← Dashboard
        </Link>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#f5f0e8', margin: '0.5rem 0 0.25rem' }}>
          Admin <span style={{ color: '#d4a843' }}>Settings</span>
        </h1>
        <p style={{ color: '#9e9890', fontFamily: 'DM Mono, monospace', fontSize: '0.8rem', margin: 0 }}>
          Manage breakroom names and inventory items
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: '#1a1916', padding: '0.4rem', borderRadius: '10px', border: '1px solid #2e2c29', width: 'fit-content' }}>
        <button style={tabStyle(activeTab === 'breakrooms')} onClick={() => setActiveTab('breakrooms')}>
          🏢 Breakrooms
        </button>
        <button style={tabStyle(activeTab === 'items')} onClick={() => setActiveTab('items')}>
          📦 Items
        </button>
      </div>

      {loading ? (
        <div style={{ color: '#9e9890', fontFamily: 'DM Mono, monospace', padding: '2rem 0' }}>Loading...</div>
      ) : activeTab === 'breakrooms' ? (
        /* BREAKROOMS TAB */
        <div style={{ background: '#1a1916', border: '1px solid #2e2c29', borderRadius: '12px', overflow: 'hidden' }}>
          <div style={{ padding: '0.85rem 1.25rem', borderBottom: '1px solid #2e2c29', background: '#242220' }}>
            <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#5c5a55' }}>
              Breakroom Names
            </span>
          </div>
          {breakrooms.map((br, i) => (
            <div key={br.id} style={{
              display: 'flex', alignItems: 'center', gap: '1rem',
              padding: '1rem 1.25rem',
              borderBottom: i < breakrooms.length - 1 ? '1px solid #2e2c29' : 'none',
              background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
            }}>
              <div style={{
                width: '32px', height: '32px', borderRadius: '8px',
                background: '#242220', border: '1px solid #3d3b37',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.8rem',
                color: '#d4a843', flexShrink: 0,
              }}>{br.id}</div>
              <input
                type="text"
                value={editing[br.id] ?? br.name}
                onChange={e => setEditing(prev => ({ ...prev, [br.id]: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveBr(br.id) }}
                style={{
                  flex: 1, background: '#0f0e0c', border: '1px solid #3d3b37',
                  color: '#f5f0e8', fontFamily: 'DM Mono, monospace', fontSize: '0.9rem',
                  padding: '0.5rem 0.75rem', borderRadius: '6px', outline: 'none',
                }}
                onFocus={e => e.target.style.borderColor = '#d4a843'}
                onBlur={e => e.target.style.borderColor = '#3d3b37'}
              />
              <button onClick={() => handleSaveBr(br.id)} disabled={savingBr === br.id || editing[br.id] === br.name} style={{
                background: savedBr === br.id ? '#4a8c6a' : '#d4a843',
                color: '#0f0e0c', fontFamily: 'Syne, sans-serif', fontWeight: 700,
                fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase',
                padding: '0.5rem 1rem', borderRadius: '6px', border: 'none',
                cursor: editing[br.id] === br.name ? 'not-allowed' : 'pointer',
                opacity: editing[br.id] === br.name ? 0.4 : 1, transition: 'all 0.15s',
              }}>
                {savingBr === br.id ? '...' : savedBr === br.id ? '✓ Saved' : 'Save'}
              </button>
            </div>
          ))}
        </div>
      ) : (
        /* ITEMS TAB */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* Add new item form */}
          <div style={{ background: '#1a1916', border: '1px solid #2e2c29', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '0.85rem 1.25rem', borderBottom: '1px solid #2e2c29', background: '#242220' }}>
              <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#5c5a55' }}>
                ＋ Add New Item
              </span>
            </div>
            <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Name + Category */}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Item Name</label>
                  <input
                    type="text" placeholder="e.g. Oat Milk" value={newName}
                    onChange={e => setNewName(e.target.value)}
                    style={inputStyle}
                    onFocus={e => e.target.style.borderColor = '#d4a843'}
                    onBlur={e => e.target.style.borderColor = '#3d3b37'}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Category</label>
                  <select
                    value={newCategory}
                    onChange={e => setNewCategory(e.target.value)}
                    style={{ ...inputStyle, cursor: 'pointer' }}
                  >
                    <option value="">Select category...</option>
                    {allCategories.map(cat => (
                      <option key={cat} value={cat}>{CATEGORY_ICONS[cat] || '📁'} {cat}</option>
                    ))}
                    <option value="__custom__">＋ New category...</option>
                  </select>
                </div>
              </div>

              {/* Custom category input */}
              {newCategory === '__custom__' && (
                <div>
                  <label style={labelStyle}>New Category Name</label>
                  <input
                    type="text" placeholder="e.g. Snacks" value={customCategory}
                    onChange={e => setCustomCategory(e.target.value)}
                    style={inputStyle}
                    onFocus={e => e.target.style.borderColor = '#d4a843'}
                    onBlur={e => e.target.style.borderColor = '#3d3b37'}
                  />
                </div>
              )}

              {/* Breakroom selection */}
              <div>
                <label style={labelStyle}>Add to Breakrooms</label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                  <button onClick={() => setSelectedBreakrooms(breakrooms.map(b => b.id))} style={smallBtnStyle}>All</button>
                  <button onClick={() => setSelectedBreakrooms([])} style={smallBtnStyle}>None</button>
                  {breakrooms.map(br => (
                    <button key={br.id} onClick={() => toggleBreakroom(br.id)} style={{
                      ...smallBtnStyle,
                      background: selectedBreakrooms.includes(br.id) ? 'rgba(212,168,67,0.15)' : 'transparent',
                      border: `1px solid ${selectedBreakrooms.includes(br.id) ? '#d4a843' : '#3d3b37'}`,
                      color: selectedBreakrooms.includes(br.id) ? '#d4a843' : '#9e9890',
                    }}>
                      {br.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add button */}
              <button
                onClick={handleAddItem}
                disabled={addingItem || !newName.trim() || !newCategory || (newCategory === '__custom__' && !customCategory.trim()) || selectedBreakrooms.length === 0}
                style={{
                  background: '#d4a843', color: '#0f0e0c',
                  fontFamily: 'Syne, sans-serif', fontWeight: 700,
                  fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase',
                  padding: '0.7rem 1.5rem', borderRadius: '8px', border: 'none',
                  cursor: 'pointer', alignSelf: 'flex-start', transition: 'all 0.15s',
                  opacity: addingItem ? 0.6 : 1,
                }}
              >
                {addingItem ? 'Adding...' : '＋ Add Item'}
              </button>
            </div>
          </div>

          {/* Existing items */}
          <div style={{ background: '#1a1916', border: '1px solid #2e2c29', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '0.85rem 1.25rem', borderBottom: '1px solid #2e2c29', background: '#242220' }}>
              <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#5c5a55' }}>
                Current Items ({items.length})
              </span>
            </div>
            {groupedItems.map(({ category, items: catItems }) => (
              <div key={category}>
                <div style={{ padding: '0.6rem 1.25rem', background: '#1e1d1b', borderBottom: '1px solid #2e2c29', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.85rem' }}>{CATEGORY_ICONS[category] || '📁'}</span>
                  <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9e9890' }}>
                    {category}
                  </span>
                </div>
                {catItems.map((item, i) => (
                  <div key={item.id} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.75rem 1.25rem',
                    borderBottom: i < catItems.length - 1 ? '1px solid #2e2c29' : '1px solid #2e2c29',
                    background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                  }}>
                    <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.88rem', color: '#f5f0e8' }}>
                      {item.name}
                    </span>
                    {confirmDelete === item.id ? (
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.75rem', color: '#9e9890' }}>
                          Remove from all breakrooms?
                        </span>
                        <button onClick={() => handleDeleteItem(item.id)} style={{
                          background: '#8c4a4a', color: '#f5f0e8',
                          fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.7rem',
                          letterSpacing: '0.06em', textTransform: 'uppercase',
                          padding: '0.35rem 0.75rem', borderRadius: '6px', border: 'none', cursor: 'pointer',
                        }}>
                          {deletingId === item.id ? '...' : 'Yes, Remove'}
                        </button>
                        <button onClick={() => setConfirmDelete(null)} style={{
                          background: 'transparent', color: '#9e9890',
                          fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.7rem',
                          letterSpacing: '0.06em', textTransform: 'uppercase',
                          padding: '0.35rem 0.75rem', borderRadius: '6px',
                          border: '1px solid #3d3b37', cursor: 'pointer',
                        }}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmDelete(item.id)} style={{
                        background: 'transparent', color: '#5c5a55',
                        fontFamily: 'DM Mono, monospace', fontSize: '0.8rem',
                        padding: '0.3rem 0.6rem', borderRadius: '6px',
                        border: '1px solid transparent', cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={e => { (e.target as HTMLElement).style.color = '#8c4a4a'; (e.target as HTMLElement).style.borderColor = '#8c4a4a' }}
                      onMouseLeave={e => { (e.target as HTMLElement).style.color = '#5c5a55'; (e.target as HTMLElement).style.borderColor = 'transparent' }}
                      >
                        ✕ Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontFamily: 'Syne, sans-serif', fontWeight: 700,
  fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase',
  color: '#5c5a55', marginBottom: '0.4rem',
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#0f0e0c', border: '1px solid #3d3b37',
  color: '#f5f0e8', fontFamily: 'DM Mono, monospace', fontSize: '0.88rem',
  padding: '0.55rem 0.75rem', borderRadius: '6px', outline: 'none',
  boxSizing: 'border-box',
}

const smallBtnStyle: React.CSSProperties = {
  fontFamily: 'DM Mono, monospace', fontSize: '0.75rem',
  padding: '0.3rem 0.7rem', borderRadius: '6px',
  border: '1px solid #3d3b37', background: 'transparent',
  color: '#9e9890', cursor: 'pointer', transition: 'all 0.15s',
}
