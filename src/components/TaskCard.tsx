import { Calendar, SquarePen, SquareUser, Trash2 } from 'lucide-react'
import type { Task, TaskStatus } from '../types/task'
import { formatRuDate, isOverdue } from '../utils/dates'
import { cx } from '../utils/cx'
import controls from '../styles/controls.module.css'
import { TaskDescription } from './TaskDescription'
import { OverdueBadge, StatusSelect } from './TaskMeta'
import styles from './TaskCard.module.css'

interface TaskCardProps {
  task: Task
  today: string
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStatusChange: (id: string, status: TaskStatus) => void
}

export const TaskCard = ({ task, today, onEdit, onDelete, onStatusChange }: TaskCardProps) => {
  const overdue = isOverdue(task, today)
  const dueToday = task.dueDate === today
  const handleEdit = () => onEdit(task)
  const handleDelete = () => onDelete(task)
  const handleStatusChange = (status: TaskStatus) => onStatusChange(task.id, status)

  return (
    <article
      className={cx(styles.card, overdue && styles.overdue)}
      aria-label={task.title}
      data-testid="task-card"
      data-overdue={overdue ? 'true' : 'false'}
    >
      <div className={styles.top}>
        <div className={styles.titleBlock}>
          <p className={styles.title}>{task.title}</p>
          <TaskDescription text={task.description} />
        </div>
        {overdue ? <OverdueBadge /> : null}
      </div>
      <p className={styles.meta}>
        <SquareUser size={15} strokeWidth={1.5} aria-hidden="true" />
        <span>{task.assignee}</span>
      </p>
      <p className={cx(styles.meta, overdue && styles.dueOverdue)}>
        <Calendar size={15} strokeWidth={1.5} aria-hidden="true" />
        <span>{formatRuDate(task.dueDate)}</span>
        {overdue ? <span className={styles.hint}>срок прошёл</span> : null}
        {dueToday && !overdue ? <span className={styles.hint}>сегодня</span> : null}
      </p>
      <div className={styles.footer}>
        <StatusSelect status={task.status} label={`Статус задачи ${task.title}`} onChange={handleStatusChange} />
        <div className={styles.actions}>
          <button type="button" className={controls.iconBtn} aria-label={`Редактировать задачу ${task.title}`} onClick={handleEdit}>
            <SquarePen size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${controls.iconBtn} ${controls.iconBtnDanger}`}
            aria-label={`Удалить задачу ${task.title}`}
            onClick={handleDelete}
          >
            <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  )
}
