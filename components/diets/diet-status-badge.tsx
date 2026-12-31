import { Badge } from "@/components/ui/badge"
import type { Diet } from "@/lib/diets-context"

const labels: Record<Diet["status"], string> = {
  draft: "Borrador",
  active: "Activo",
  completed: "Completado",
}

export function DietStatusBadge({ status }: { status: Diet["status"] }) {
  return <Badge variant={status === "active" ? "default" : "secondary"}>{labels[status]}</Badge>
}
