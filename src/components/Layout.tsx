import React from 'react'
import Navigation from './Navigation'

interface LayoutProps {
  children: React.ReactNode
  showNavigation?: boolean
}

export default function Layout({ children, showNavigation = false }: LayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 w-full">
      {/* Main content — padding-bottom on mobile so bottom nav doesn't overlap */}
      <div className={showNavigation ? 'pb-16 sm:pb-0' : ''}>
        {children}
      </div>

      {/* Mobile bottom tab bar (hidden on sm+, where Desktop nav is built into each page header) */}
      {showNavigation && <Navigation />}
    </div>
  )
}
