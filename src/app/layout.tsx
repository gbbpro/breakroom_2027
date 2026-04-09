import type { Metadata } from 'next'
import './globals.css'
import NavBar from '@/components/NavBar'

export const metadata: Metadata = {
  title: 'breakroomINV',
  description: 'Breakroom Inventory Management System',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <NavBar />
        <main style={{ minHeight: '100vh', paddingTop: '64px' }}>
          {children}
        </main>
      </body>
    </html>
  )
}
