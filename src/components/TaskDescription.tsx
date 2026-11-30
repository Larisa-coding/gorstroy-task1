import styles from './TaskDescription.module.css'

interface TaskDescriptionProps {
  text?: string
}

export const TaskDescription = ({ text }: TaskDescriptionProps) => {
  const value = text?.trim() ?? ''
  if (!value) return null

  return (
    <p className={styles.text} data-testid="task-description">
      {value}
    </p>
  )
}
