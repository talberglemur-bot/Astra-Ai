'use client'

const MIN_AGE = 6
const MAX_AGE = 80
const OFFSETS = [-2, -1, 0, 1, 2]
const TICKS = Array.from({ length: 41 }, (_, i) => i - 20)

export function AgeDial({ value, onChange }: { value: number; onChange: (age: number) => void }) {
  return (
    <div className="ob-dial">
      <div className="ob-dial-numbers" aria-hidden="true">
        {OFFSETS.map((offset) => {
          const age = value + offset
          if (age < MIN_AGE || age > MAX_AGE) return <span key={offset} className="ob-dial-num" />
          return (
            <button
              key={offset}
              type="button"
              tabIndex={-1}
              className="ob-dial-num"
              data-distance={Math.abs(offset)}
              onClick={() => onChange(age)}
            >
              {age}
            </button>
          )
        })}
      </div>
      <div className="ob-dial-arc" aria-hidden="true">
        {TICKS.map((tick) => (
          <i
            key={tick}
            data-major={tick % 5 === 0 ? '' : undefined}
            style={{ transform: `rotate(${tick * 3.2}deg) translateY(-260px)` }}
          />
        ))}
        <span className="ob-dial-needle" />
      </div>
      <label className="sr-only" htmlFor="age-range">
        Alder
      </label>
      <input
        id="age-range"
        className="ob-dial-range"
        type="range"
        min={MIN_AGE}
        max={MAX_AGE}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  )
}
