'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

type Breakroom = { id: number; name: string }

export default function NavBar() {
  const pathname = usePathname()
  const [breakrooms, setBreakrooms] = useState<Breakroom[]>([])

  useEffect(() => {
    fetch('/api/breakrooms')
      .then(r => r.json())
      .then(setBreakrooms)
  }, [])

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
      background: 'rgba(15,14,12,0.92)', backdropFilter: 'blur(12px)',
      borderBottom: '1px solid #2e2c29', height: '64px',
      display: 'flex', alignItems: 'center', padding: '0 2rem',
      justifyContent: 'space-between',
    }}>
      <Link href="/" style={{ textDecoration: 'none' }}>
        <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '1.2rem', color: '#d4a843', letterSpacing: '0.05em' }}>
          breakroom<span style={{ color: '#f5f0e8' }}>INV</span>
        </span>
      </Link>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        {breakrooms.map(br => (
          <Link key={br.id} href={`/breakroom/${br.id}`} style={{ textDecoration: 'none' }}>
            <span style={{
              fontFamily: 'DM Mono, monospace', fontSize: '0.72rem',
              padding: '0.35rem 0.7rem', borderRadius: '6px',
              border: `1px solid ${pathname === `/breakroom/${br.id}` ? '#d4a843' : '#3d3b37'}`,
              color: pathname === `/breakroom/${br.id}` ? '#d4a843' : '#9e9890',
              background: pathname === `/breakroom/${br.id}` ? 'rgba(212,168,67,0.1)' : 'transparent',
              display: 'inline-block', whiteSpace: 'nowrap',
            }}>
              {br.name}
            </span>
          </Link>
        ))}
        <Link href="/admin" style={{ textDecoration: 'none', marginLeft: '0.5rem' }}>
          <span style={{
            fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '0.7rem',
            letterSpacing: '0.08em', textTransform: 'uppercase',
            padding: '0.35rem 0.8rem', borderRadius: '6px',
            border: `1px solid ${pathname === '/admin' ? '#d4a843' : '#3d3b37'}`,
            color: pathname === '/admin' ? '#d4a843' : '#5c5a55',
            background: pathname === '/admin' ? 'rgba(212,168,67,0.1)' : 'transparent',
            display: 'inline-block',
          }}>
            ⚙ Admin
          </span>
        </Link>
      </div>
    </nav>
  )
}
