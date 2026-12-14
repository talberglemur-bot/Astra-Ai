import type { Metadata, Viewport } from 'next'
import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'

export const metadata: Metadata = {
  title: 'Kom i gang – Astra AI',
  description: 'Fortell oss litt om deg, så lager Astra en studieplan som passer deg.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0d0d10',
}

export default function OnboardingPage() {
  return <OnboardingFlow />
}
