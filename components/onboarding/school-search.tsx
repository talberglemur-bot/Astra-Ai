'use client'

import { useMemo, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { schools } from './data'

function Highlight({ text, query }: { text: string; query: string }) {
  const index = text.toLowerCase().indexOf(query.toLowerCase())
  if (!query || index < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + query.length)}</mark>
      {text.slice(index + query.length)}
    </>
  )
}

export function SchoolSearch({ onSelect }: { onSelect: (school: string) => void }) {
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  const matches = useMemo(
    () => (trimmed ? schools.filter((s) => s.name.toLowerCase().includes(trimmed.toLowerCase())).slice(0, 5) : []),
    [trimmed],
  )

  return (
    <div className="ob-step">
      <h1 className="ob-title text-balance">Hvilken skole går du på?</h1>
      <p className="ob-subtitle">Vi tilpasser innholdet til læreplanen din.</p>
      <div className="ob-search">
        <Search aria-hidden="true" />
        <label htmlFor="school-query" className="sr-only">
          Søk etter skole
        </label>
        <input
          id="school-query"
          autoFocus
          autoComplete="off"
          placeholder="Søk etter skolen din"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query ? (
          <button type="button" className="ob-search-clear" aria-label="Tøm søk" onClick={() => setQuery('')}>
            <X aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <ul className="ob-list" role="list" aria-live="polite">
        {matches.map((school) => (
          <li key={school.name}>
            <button type="button" className="ob-option ob-school" onClick={() => onSelect(school.name)}>
              <span className="ob-option-text">
                <span>
                  <Highlight text={school.name} query={trimmed} />
                </span>
                <small>{school.address}</small>
              </span>
            </button>
          </li>
        ))}
        {trimmed ? (
          <li>
            <button type="button" className="ob-option ob-school-add" onClick={() => onSelect(trimmed)}>
              <Plus aria-hidden="true" className="ob-option-icon" />
              <span>{`Legg til «${trimmed}» som din skole`}</span>
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  )
}
