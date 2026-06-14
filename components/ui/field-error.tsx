import { cn } from "@/lib/utils"

interface FieldErrorProps {
  message?: string
  className?: string
}

export function FieldError({ message, className }: FieldErrorProps) {
  if (!message) return null
  return (
    <p className={cn("text-sm font-medium text-destructive", className)} role="alert">
      {message}
    </p>
  )
}

// Shared class applied to inputs/selects/textareas when a field has an error
export const errorFieldClass = "border-destructive focus-visible:ring-destructive"
