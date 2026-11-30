import { X } from 'lucide-react'
import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { DESCRIPTION_MAX_LENGTH, STATUS_LABELS, TASK_STATUSES, isTaskStatus, type Task, type TaskDraft, type TaskFieldErrors, type TaskStatus } from '../types/task'
import { hasErrors, validateTaskDraft } from '../utils/taskHelpers'
import { cx } from '../utils/cx'
import { useDialog } from '../hooks/useDialog'
import controls from '../styles/controls.module.css'
import styles from './TaskForm.module.css'

interface TaskFormProps {
  mode: 'create' | 'edit'
  initial?: Task
  employees: string[]
  onCancel: () => void
  onSubmit: (draft: TaskDraft) => void
}

export const TaskForm = ({ mode, initial, employees, onCancel, onSubmit }: TaskFormProps) => {
  const titleId = useId()
  const dialogRef = useDialog(onCancel)
  const submittingRef = useRef(false)
  const knownAssignee = initial ? employees.includes(initial.assignee) : false
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? 'new')
  const [assigneeChoice, setAssigneeChoice] = useState(() => {
    if (initial && knownAssignee) return initial.assignee
    if (employees.length === 0) return '__new__'
    return ''
  })
  const [newAssignee, setNewAssignee] = useState(initial && !knownAssignee ? initial.assignee : '')
  const [errors, setErrors] = useState<TaskFieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const clearError = (field: keyof TaskFieldErrors) => {
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setTitle(event.target.value)
    clearError('title')
  }

  const handleDescriptionChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(event.target.value)
    clearError('description')
  }

  const handleDueChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDueDate(event.target.value)
    clearError('dueDate')
  }

  const handleStatusChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value
    if (isTaskStatus(value)) setStatus(value)
  }

  const handleAssigneeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setAssigneeChoice(event.target.value)
    clearError('assignee')
  }

  const handleNewAssigneeChange = (event: ChangeEvent<HTMLInputElement>) => {
    setNewAssignee(event.target.value)
    clearError('assignee')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submittingRef.current) return

    const draft: TaskDraft = {
      title,
      description,
      assignee: assigneeChoice === '__new__' ? newAssignee : assigneeChoice,
      dueDate,
      status,
    }
    const nextErrors = validateTaskDraft(draft)
    if (hasErrors(nextErrors)) {
      setErrors(nextErrors)
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    onSubmit({
      title: draft.title.trim(),
      description: (draft.description ?? '').trim(),
      assignee: draft.assignee.trim(),
      dueDate: draft.dueDate.trim(),
      status: draft.status,
    })
  }

  return (
    <div className={styles.overlay}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className={styles.head}>
          <div>
            <h2 id={titleId} className={styles.heading}>
              {mode === 'create' ? 'Новая задача' : 'Редактирование задачи'}
            </h2>
            <p className={styles.lead}>
              {mode === 'create' ? 'Заполните поля и сохраните задачу.' : 'Правки запишутся в эту же задачу.'}
            </p>
          </div>
          <button type="button" className={controls.iconBtn} aria-label="Закрыть" onClick={onCancel}>
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={controls.field}>
            <label className={controls.label} htmlFor="task-title">
              Название <span className={controls.required}>*</span>
            </label>
            <input
              id="task-title"
              className={cx(controls.input, errors.title && controls.invalid)}
              value={title}
              onChange={handleTitleChange}
              data-autofocus="true"
              maxLength={180}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'task-title-error' : undefined}
              placeholder="Что нужно сделать"
            />
            <p className={controls.hint}>{title.trim().length}/150</p>
            {errors.title ? (
              <p id="task-title-error" className={controls.error} role="alert">
                {errors.title}
              </p>
            ) : null}
          </div>

          <div className={controls.field}>
            <label className={controls.label} htmlFor="task-description">
              Описание
            </label>
            <textarea
              id="task-description"
              className={cx(controls.textarea, errors.description && controls.invalid)}
              value={description}
              onChange={handleDescriptionChange}
              maxLength={DESCRIPTION_MAX_LENGTH}
              rows={3}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'task-description-error' : 'task-description-hint'}
              placeholder="Необязательно"
            />
            <p id="task-description-hint" className={controls.hint}>
              {description.trim().length}/{DESCRIPTION_MAX_LENGTH}
            </p>
            {errors.description ? (
              <p id="task-description-error" className={controls.error} role="alert">
                {errors.description}
              </p>
            ) : null}
          </div>

          <div className={controls.field}>
            <label className={controls.label} htmlFor="task-assignee">
              Ответственный <span className={controls.required}>*</span>
            </label>
            <select
              id="task-assignee"
              className={cx(controls.select, errors.assignee && assigneeChoice !== '__new__' && controls.invalid)}
              value={assigneeChoice}
              onChange={handleAssigneeChange}
              aria-invalid={Boolean(errors.assignee) && assigneeChoice !== '__new__'}
              aria-describedby={errors.assignee ? 'task-assignee-error' : undefined}
            >
              <option value="">Выберите сотрудника</option>
              {employees.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
              <option value="__new__">Добавить нового сотрудника</option>
            </select>
            {assigneeChoice === '__new__' ? (
              <input
                id="task-assignee-new"
                className={cx(controls.input, errors.assignee && controls.invalid)}
                value={newAssignee}
                onChange={handleNewAssigneeChange}
                placeholder="Фамилия и имя"
                aria-label="Имя нового сотрудника"
                aria-invalid={Boolean(errors.assignee)}
                aria-describedby={errors.assignee ? 'task-assignee-error' : undefined}
              />
            ) : null}
            {errors.assignee ? (
              <p id="task-assignee-error" className={controls.error} role="alert">
                {errors.assignee}
              </p>
            ) : null}
          </div>

          <div className={controls.field}>
            <label className={controls.label} htmlFor="task-due">
              Срок <span className={controls.required}>*</span>
            </label>
            <input
              id="task-due"
              type="date"
              className={cx(controls.input, errors.dueDate && controls.invalid)}
              value={dueDate}
              onChange={handleDueChange}
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={errors.dueDate ? 'task-due-error' : undefined}
            />
            {errors.dueDate ? (
              <p id="task-due-error" className={controls.error} role="alert">
                {errors.dueDate}
              </p>
            ) : null}
          </div>

          <div className={controls.field}>
            <label className={controls.label} htmlFor="task-status">
              Статус
            </label>
            <select id="task-status" className={controls.select} value={status} onChange={handleStatusChange}>
              {TASK_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.actions}>
            <button type="button" className={`${controls.btn} ${controls.btnGhost}`} onClick={onCancel} disabled={submitting}>
              Отмена
            </button>
            <button type="submit" className={`${controls.btn} ${controls.btnPrimary}`} disabled={submitting}>
              Сохранить задачу
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
