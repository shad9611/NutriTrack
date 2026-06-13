"use client"

import Link from "next/link"
import { usePatients } from "@/lib/patients-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar } from "@/components/ui/avatar"
import { ArrowRight } from "lucide-react"

export function RecentPatients() {
  const { patients } = usePatients()
  const recentPatients = patients.slice(0, 5)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Pacientes Recientes</CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/patients">
            Ver todos
            <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {recentPatients.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No hay pacientes registrados aún</p>
        ) : (
          <div className="space-y-4">
            {recentPatients.map((patient) => (
              <Link
                key={patient.id}
                href={`/dashboard/patients/${patient.id}`}
                className="flex items-center gap-4 p-3 rounded-lg hover:bg-accent transition-colors"
              >
                <Avatar className="h-10 w-10">
                  <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary font-semibold">
                    {patient.name.charAt(0).toUpperCase()}
                  </div>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{patient.name}</p>
                  <p className="text-sm text-muted-foreground truncate">{patient.email}</p>
                </div>
                <Badge variant={patient.status === "active" ? "default" : "secondary"}>
                  {patient.status === "active" ? "Activo" : "Inactivo"}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
