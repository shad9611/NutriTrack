"use client"

import { useState } from "react"
import Link from "next/link"
import { usePatients } from "@/lib/patients-context"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar } from "@/components/ui/avatar"
import { Search, Mail, Phone } from "lucide-react"

export function PatientList() {
  const { patients, loading, error } = usePatients()
  const [searchTerm, setSearchTerm] = useState("")

  const filteredPatients = patients.filter(
    (patient) =>
      patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.email.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar pacientes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          No fue posible cargar los pacientes: {error}
        </p>
      )}

      {loading ? (
        <p role="status" className="py-8 text-center text-sm text-muted-foreground">
          Cargando pacientes...
        </p>
      ) : filteredPatients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">No se encontraron pacientes</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPatients.map((patient) => (
            <Link key={patient.id} href={`/dashboard/patients/${patient.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <Avatar className="h-12 w-12">
                      <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary font-semibold text-lg">
                        {patient.name.charAt(0).toUpperCase()}
                      </div>
                    </Avatar>
                    <Badge variant={patient.status === "active" ? "default" : "secondary"}>
                      {patient.status === "active" ? "Activo" : "Inactivo"}
                    </Badge>
                  </div>

                  <h3 className="font-semibold text-lg mb-1">{patient.name}</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    {patient.age} años • {patient.gender === "male" ? "Masculino" : "Femenino"}
                  </p>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{patient.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{patient.phone}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
