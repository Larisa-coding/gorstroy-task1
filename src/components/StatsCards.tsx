import { Rows3, Square, SquareArrowRight, TriangleAlert } from 'lucide-react'
import type { MouseEvent } from 'react'
import { isStatusFilter, type StatusFilter, type TaskStats } from '../types/task'
import { cx } from '../utils/cx'
import { nextStatusFilter } from '../utils/taskHelpers'
import styles from './StatsCards.module.css'

interface StatsCardsProps {
  stats: TaskStats
  status: StatusFilter
  onStatusChange: (status: StatusFilter) => void
}

const cards = [
  { key: 'total', label: 'Всего задач', filter: 'all', icon: Rows3, tone: 'neutral' },
  { key: 'newCount', label: 'Новые', filter: 'new', icon: Square, tone: 'neutral' },
  { key: 'inProgress', label: 'В работе', filter: 'in_progress', icon: SquareArrowRight, tone: 'progress' },
  { key: 'overdue', label: 'Просрочено', filter: 'overdue', icon: TriangleAlert, tone: 'overdue' },
] as const

export const StatsCards = ({ stats, status, onStatusChange }: StatsCardsProps) => {
  const handleCardClick = (event: MouseEvent<HTMLButtonElement>) => {
    const value = event.currentTarget.dataset.filter ?? ''
    if (!isStatusFilter(value)) return
    onStatusChange(nextStatusFilter(status, value))
  }

  return (
    <section className={styles.grid} aria-label="Сводка по задачам">
      {cards.map((card) => {
        const Icon = card.icon
        const value = stats[card.key]
        const pressed = status === card.filter
        const highlighted = card.key === 'overdue' && value > 0
        return (
          <button
            key={card.key}
            type="button"
            className={cx(styles.card, highlighted && styles.cardOverdue, pressed && styles.cardSelected)}
            aria-pressed={pressed}
            data-filter={card.filter}
            onClick={handleCardClick}
          >
            <span className={cx(styles.icon, styles[card.tone])}>
              <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className={styles.value} data-testid={`stat-${card.key}`}>
              {value}
            </span>
            <span className={styles.label}>{card.label}</span>
          </button>
        )
      })}
    </section>
  )
}
