"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Utensils, ArrowLeft } from "lucide-react"

export default function ForgotPasswordPage() {
  const router = useRouter()
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [code, setCode] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const generatedCode = await requestPasswordReset(email)
      setCode(generatedCode)
      // In production, the code would be sent via email
      // For development, we'll show it to the user
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al solicitar restablecimiento")
    } finally {
      setLoading(false)
    }
  }

  const handleContinue = () => {
    router.push(`/reset-password?email=${encodeURIComponent(email)}`)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary">
              <Utensils className="h-6 w-6 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">¿Olvidaste tu contraseña?</CardTitle>
          <CardDescription>
            {code ? "Código de verificación generado" : "Ingresa tu email y te enviaremos un código de verificación"}
          </CardDescription>
        </CardHeader>
        {!code ? (
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="tu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4">
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Enviando..." : "Enviar código"}
              </Button>
              <Link
                href="/login"
                className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver al inicio de sesión
              </Link>
            </CardFooter>
          </form>
        ) : (
          <CardContent className="space-y-4">
            <div className="rounded-md bg-primary/10 p-4 space-y-2">
              <p className="text-sm font-medium text-center">Tu código de verificación es:</p>
              <p className="text-3xl font-bold text-center text-primary tracking-wider">{code}</p>
              <p className="text-xs text-muted-foreground text-center">Este código expirará en 10 minutos</p>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              En un entorno de producción, este código se enviaría a tu email.
            </p>
            <Button onClick={handleContinue} className="w-full">
              Continuar con el restablecimiento
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  )
}
