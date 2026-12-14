'use client'

import { useCallback, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { ChoiceStep } from './choice-step'
import { AgeDial } from './age-dial'
import { SchoolSearch } from './school-search'
import { PlanLoading } from './plan-loading'
import { levels, roles, sources, stressLabels, worries } from './data'

type Answers = {
  role?: string
  source?: string
  name: string
  age: number
  level?: string
  worry?: string
  stress: number
  school?: string
}

const STEPS = ['role', 'source', 'name', 'age', 'hello', 'level', 'worry', 'stress', 'school', 'plan'] as const
type Step = (typeof STEPS)[number]

const SEGMENTS: Record<Step, [segment: number, fill: number]> = {
  role: [0, 0.15],
  source: [0, 0.35],
  name: [0, 0.55],
  age: [0, 0.75],
  hello: [0, 1],
  level: [1, 0.35],
  worry: [1, 0.7],
  stress: [1, 1],
  school: [2, 0.6],
  plan: [2, 1],
}

function ProgressBar({ step }: { step: Step }) {
  const [segment, fill] = SEGMENTS[step]
  return (
    <div className="ob-progress" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span key={i}>
          <i style={{ width: i < segment ? '100%' : i === segment ? `${fill * 100}%` : '0%' }} />
        </span>
      ))}
    </div>
  )
}

export function OnboardingFlow() {
  const router = useRouter()
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Answers>({ name: '', age: 16, stress: 3 })
  const step = STEPS[index]

  const next = () => setIndex((i) => Math.min(STEPS.length - 1, i + 1))
  const back = () => (index === 0 ? router.push('/') : setIndex((i) => i - 1))
  const choose = (key: keyof Answers) => (value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }))
    window.setTimeout(next, 180)
  }
  const finish = useCallback(() => router.push('/'), [router])

  const submitName = (event: FormEvent) => {
    event.preventDefault()
    if (answers.name.trim()) next()
  }

  const firstName = answers.name.trim().split(' ')[0]

  return (
    <main className="onboarding">
      {step !== 'plan' ? (
        <header className="ob-header">
          <button type="button" className="ob-back" onClick={back} aria-label="Tilbake">
            <ArrowLeft aria-hidden="true" />
          </button>
          <ProgressBar step={step} />
          <span className="ob-locale" aria-label="Språk: norsk">
            <span className="ob-flag ob-flag-sm" aria-hidden="true" />
            NO
          </span>
        </header>
      ) : null}
      <p className="sr-only" aria-live="polite">{`Steg ${index + 1} av ${STEPS.length}`}</p>

      <div className="ob-body" key={step}>
        {step === 'role' && (
          <ChoiceStep title="Velg din rolle" variant="cards" choices={roles} selected={answers.role} onSelect={choose('role')} />
        )}
        {step === 'source' && (
          <ChoiceStep title="Hvor hørte du om Astra?" choices={sources} selected={answers.source} onSelect={choose('source')} />
        )}
        {step === 'name' && (
          <form className="ob-step ob-step-fill" onSubmit={submitName}>
            <h1 className="ob-title text-balance">Hva heter du?</h1>
            <label htmlFor="ob-name" className="sr-only">Navn</label>
            <input
              id="ob-name"
              className="ob-input"
              autoFocus
              autoComplete="given-name"
              maxLength={60}
              placeholder="Fornavn"
              value={answers.name}
              onChange={(event) => setAnswers((a) => ({ ...a, name: event.target.value }))}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault()
              }}
            />
            <button type="submit" className="ob-primary" disabled={!answers.name.trim()}>Fortsett</button>
          </form>
        )}
        {step === 'age' && (
          <div className="ob-step ob-step-fill">
            <h1 className="ob-title text-balance">{`Hvor gammel er du, ${firstName}?`}</h1>
            <AgeDial value={answers.age} onChange={(age) => setAnswers((a) => ({ ...a, age }))} />
            <button type="button" className="ob-primary" onClick={next}>Fortsett</button>
          </div>
        )}
        {step === 'hello' && (
          <div className="ob-step ob-step-fill ob-hello">
            <span className="ob-pill">Velkommen</span>
            <h1 className="ob-title ob-title-xl text-balance">{`Hei, ${firstName}.`}</h1>
            <p className="ob-subtitle text-pretty">
              Noen raske spørsmål til, så lager vi en studieplan som passer akkurat deg.
            </p>
            <button type="button" className="ob-primary" onClick={next}>La oss starte</button>
          </div>
        )}
        {step === 'level' && (
          <ChoiceStep title="Hvilket utdanningsnivå er du på?" choices={levels} selected={answers.level} onSelect={choose('level')} />
        )}
        {step === 'worry' && (
          <ChoiceStep
            title="Hva bekymrer deg mest med denne eksamenen?"
            choices={worries}
            selected={answers.worry}
            onSelect={choose('worry')}
          />
        )}
        {step === 'stress' && (
          <div className="ob-step ob-step-fill">
            <h1 className="ob-title text-balance">Hvor stresset er du for skolen akkurat nå?</h1>
            <div className="ob-stress">
              <output htmlFor="ob-stress" className="ob-stress-value">{answers.stress}</output>
              <p className="ob-stress-label">{stressLabels[answers.stress - 1]}</p>
              <label htmlFor="ob-stress" className="sr-only">Stressnivå fra 1 til 5</label>
              <input
                id="ob-stress"
                type="range"
                min={1}
                max={5}
                value={answers.stress}
                aria-valuetext={stressLabels[answers.stress - 1]}
                onChange={(event) => setAnswers((a) => ({ ...a, stress: Number(event.target.value) }))}
              />
              <div className="ob-stress-scale" aria-hidden="true">
                <span>Rolig</span>
                <span>Stresset</span>
              </div>
            </div>
            <button type="button" className="ob-primary" onClick={next}>Fortsett</button>
          </div>
        )}
        {step === 'school' && <SchoolSearch onSelect={choose('school')} />}
        {step === 'plan' && <PlanLoading onDone={finish} />}
      </div>
    </main>
  )
}
