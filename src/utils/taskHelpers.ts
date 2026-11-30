import type { StatusFilter, Task, TaskDraft, TaskFieldErrors, TaskStats, TaskStatus } from '../types/task'
import { DESCRIPTION_MAX_LENGTH, isTaskStatus } from '../types/task'
import { addDaysLocal, isOverdue, isValidISODate, todayLocalISO } from './dates'

export const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const normalizeDraft = (draft: TaskDraft): TaskDraft & { description: string } => ({
  title: draft.title.trim(),
  assignee: draft.assignee.trim(),
  dueDate: draft.dueDate.trim(),
  status: draft.status,
  description: (draft.description ?? '').trim(),
})

export const nextStatusFilter = (current: StatusFilter, selected: StatusFilter): StatusFilter => {
  if (selected === 'all' || current === selected) return 'all'
  return selected
}

const taskFromDraft = (base: Pick<Task, 'id' | 'createdAt' | 'updatedAt'>, draft: TaskDraft): Task => {
  const normalized = normalizeDraft(draft)
  const task: Task = {
    id: base.id,
    title: normalized.title,
    assignee: normalized.assignee,
    dueDate: normalized.dueDate,
    status: normalized.status,
    createdAt: base.createdAt,
    updatedAt: base.updatedAt,
  }
  if (normalized.description) task.description = normalized.description
  return task
}

export const validateTaskDraft = (draft: TaskDraft): TaskFieldErrors => {
  const errors: TaskFieldErrors = {}
  const title = draft.title.trim()
  const assignee = draft.assignee.trim()
  const dueDate = draft.dueDate.trim()

  if (title.length < 2) {
    errors.title = 'Введите название — не короче 2 символов'
  } else if (title.length > 150) {
    errors.title = 'Название не длиннее 150 символов'
  }

  if (!assignee) {
    errors.assignee = 'Укажите ответственного'
  } else if (assignee.length < 2) {
    errors.assignee = 'Имя сотрудника — не короче 2 символов'
  } else if (assignee.length > 80) {
    errors.assignee = 'Имя сотрудника не длиннее 80 символов'
  }

  if (!dueDate) {
    errors.dueDate = 'Укажите срок'
  } else if (!isValidISODate(dueDate)) {
    errors.dueDate = 'Укажите корректную дату'
  }

  if (!isTaskStatus(draft.status)) {
    errors.status = 'Выберите статус'
  }

  if ((draft.description ?? '').trim().length > DESCRIPTION_MAX_LENGTH) {
    errors.description = 'Описание не длиннее 1000 символов'
  }

  return errors
}

export const hasErrors = (errors: TaskFieldErrors): boolean => Object.values(errors).some(Boolean)

export const createTask = (draft: TaskDraft, id: string, nowIso: string): Task =>
  taskFromDraft({ id, createdAt: nowIso, updatedAt: nowIso }, draft)

export const addTask = (tasks: readonly Task[], draft: TaskDraft, id: string, nowIso: string): Task[] => [
  ...tasks,
  createTask(draft, id, nowIso),
]

export const replaceTask = (tasks: readonly Task[], id: string, draft: TaskDraft, nowIso: string): Task[] =>
  tasks.map((task) => {
    if (task.id !== id) return task
    return taskFromDraft({ id: task.id, createdAt: task.createdAt, updatedAt: nowIso }, draft)
  })

export const replaceStatus = (
  tasks: readonly Task[],
  id: string,
  status: TaskStatus,
  nowIso: string,
): Task[] => tasks.map((task) => (task.id === id ? { ...task, status, updatedAt: nowIso } : task))

export const removeTaskById = (tasks: readonly Task[], id: string): Task[] =>
  tasks.filter((task) => task.id !== id)

export const listAssignees = (tasks: readonly Task[]): string[] => {
  const names = new Set<string>()
  for (const task of tasks) {
    const name = task.assignee.trim()
    if (name) names.add(name)
  }
  return Array.from(names).sort((left, right) => left.localeCompare(right, 'ru'))
}

export const filterTasks = (
  tasks: readonly Task[],
  filters: { assignee: string; status: StatusFilter },
  today: string,
): Task[] =>
  tasks.filter((task) => {
    if (filters.assignee !== 'all' && task.assignee.trim() !== filters.assignee) return false
    if (filters.status === 'all') return true
    if (filters.status === 'overdue') return isOverdue(task, today)
    return task.status === filters.status
  })

export const sortTasks = (tasks: readonly Task[], today: string): Task[] =>
  tasks
    .map((task, index) => ({ task, index }))
    .sort((left, right) => {
      const leftOverdue = isOverdue(left.task, today)
      const rightOverdue = isOverdue(right.task, today)
      if (leftOverdue !== rightOverdue) return leftOverdue ? -1 : 1
      if (left.task.dueDate !== right.task.dueDate) {
        return left.task.dueDate < right.task.dueDate ? -1 : 1
      }
      if (left.task.createdAt !== right.task.createdAt) {
        return left.task.createdAt < right.task.createdAt ? -1 : 1
      }
      return left.index - right.index
    })
    .map((item) => item.task)

export const computeStats = (tasks: readonly Task[], today: string): TaskStats => ({
  total: tasks.length,
  newCount: tasks.filter((task) => task.status === 'new').length,
  inProgress: tasks.filter((task) => task.status === 'in_progress').length,
  overdue: tasks.filter((task) => isOverdue(task, today)).length,
})

export const formatFoundCount = (count: number): string => {
  const mod10 = count % 10
  const mod100 = count % 100
  let word = 'задач'
  if (mod10 === 1 && mod100 !== 11) word = 'задача'
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) word = 'задачи'
  return `Найдено: ${count} ${word}`
}

const minutesAgo = (now: Date, minutes: number): string =>
  new Date(now.getTime() - minutes * 60_000).toISOString()

export const createDemoTasks = (now = new Date()): Task[] => {
  const today = todayLocalISO(now)
  const rows: Array<{
    title: string
    assignee: string
    dueOffset: number
    status: TaskStatus
  }> = [
    {
      title: 'Подготовить еженедельный отчет',
      assignee: 'Анна Соколова',
      dueOffset: -3,
      status: 'in_progress',
    },
    {
      title: 'Проверить документы по объекту',
      assignee: 'Игорь Петров',
      dueOffset: 0,
      status: 'new',
    },
    {
      title: 'Согласовать график работ',
      assignee: 'Мария Лебедева',
      dueOffset: 5,
      status: 'in_progress',
    },
    {
      title: 'Подготовить презентацию',
      assignee: 'Анна Соколова',
      dueOffset: 2,
      status: 'new',
    },
    {
      title: 'Обновить информацию по проекту',
      assignee: 'Сергей Орлов',
      dueOffset: -6,
      status: 'completed',
    },
    {
      title: 'Проверить выполнение поручений',
      assignee: 'Игорь Петров',
      dueOffset: 9,
      status: 'new',
    },
    {
      title: 'Подготовить материалы для совещания',
      assignee: 'Мария Лебедева',
      dueOffset: 1,
      status: 'in_progress',
    },
    {
      title: 'Согласовать сроки с подрядчиком',
      assignee: 'Елена Кузнецова',
      dueOffset: 4,
      status: 'completed',
    },
  ]

  return rows.map((row, index) => {
    const createdAt = minutesAgo(now, (rows.length - index) * 15)
    return {
      id: `demo-${index + 1}`,
      title: row.title,
      assignee: row.assignee,
      dueDate: addDaysLocal(today, row.dueOffset),
      status: row.status,
      createdAt,
      updatedAt: createdAt,
    }
  })
}
