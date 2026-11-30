export const TASK_STATUSES = ['new', 'in_progress', 'completed'] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]

export type StatusFilter = 'all' | TaskStatus | 'overdue'

export const DESCRIPTION_MAX_LENGTH = 1000

export interface Task {
  id: string
  title: string
  assignee: string
  dueDate: string
  status: TaskStatus
  description?: string
  createdAt: string
  updatedAt: string
}

export interface TaskDraft {
  title: string
  assignee: string
  dueDate: string
  status: TaskStatus
  description?: string
}

export interface TaskFieldErrors {
  title?: string
  assignee?: string
  dueDate?: string
  status?: string
  description?: string
}

export interface TaskStats {
  total: number
  newCount: number
  inProgress: number
  overdue: number
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  new: 'Новая',
  in_progress: 'В работе',
  completed: 'Выполнена',
}

export const ALL_ASSIGNEES = 'all'

export const isTaskStatus = (value: unknown): value is TaskStatus =>
  value === 'new' || value === 'in_progress' || value === 'completed'

export const isStatusFilter = (value: string): value is StatusFilter =>
  value === 'all' || value === 'overdue' || isTaskStatus(value)
