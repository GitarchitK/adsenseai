import { Suspense } from 'react'
import type { Metadata } from 'next'
import { Navbar } from '@/components/navbar'
import { FinishSignIn } from './finish-sign-in'

export const metadata: Metadata = { title: 'Signing in', robots: { index: false, follow: false } }

export default function FinishPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
        <Suspense>
          <FinishSignIn />
        </Suspense>
      </main>
    </div>
  )
}
