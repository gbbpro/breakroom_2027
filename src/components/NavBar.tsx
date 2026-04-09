'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function NavBar() {
  const pathname = usePathname()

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
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        {[1,2,3,4,5,6,7].map(n => (
          <Link key={n} href={`/breakroom/${n}`} style={{ textDecoration: 'none' }}>
            <span style={{
              fontFamily: 'DM Mono, monospace', fontSize: '0.75rem',
              padding: '0.35rem 0.7rem', borderRadius: '6px',
              border: `1px solid ${pathname === `/breakroom/${n}` ? '#d4a843' : '#3d3b37'}`,
              color: pathname === `/breakroom/${n}` ? '#d4a843' : '#9e9890',
              background: pathname === `/breakroom/${n}` ? 'rgba(212,168,67,0.1)' : 'transparent',
              display: 'inline-block',
            }}>
              BR{n}
            </span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
