import type { Choice } from './data'

type ChoiceStepProps = {
  title: string
  subtitle?: string
  choices: Choice[]
  selected?: string
  variant?: 'list' | 'cards'
  onSelect: (value: string) => void
}

export function ChoiceStep({ title, subtitle, choices, selected, variant = 'list', onSelect }: ChoiceStepProps) {
  return (
    <div className="ob-step">
      <h1 className="ob-title text-balance">{title}</h1>
      {subtitle ? <p className="ob-subtitle text-pretty">{subtitle}</p> : null}
      <ul className={variant === 'cards' ? 'ob-cards' : 'ob-list'} role="list">
        {choices.map(({ value, label, hint, icon: Icon }) => (
          <li key={value}>
            <button
              type="button"
              className={variant === 'cards' ? 'ob-card' : 'ob-option'}
              aria-pressed={selected === value}
              onClick={() => onSelect(value)}
            >
              {variant === 'list' && Icon ? <Icon className="ob-option-icon" aria-hidden="true" /> : null}
              <span className="ob-option-text">
                <span>{label}</span>
                {hint ? <small className={variant === 'cards' ? 'ob-card-hint' : undefined}>{hint}</small> : null}
              </span>
              {variant === 'cards' && Icon ? (
                <span className="ob-card-art" aria-hidden="true">
                  <Icon strokeWidth={1.4} />
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
