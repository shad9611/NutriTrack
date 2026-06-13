"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

interface User {
  id: string
  email: string
  name: string
  role: "nutritionist" | "admin"
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  logout: () => void
  requestPasswordReset: (email: string) => Promise<string>
  resetPassword: (email: string, code: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is logged in from localStorage
    const storedUser = localStorage.getItem("user")
    if (storedUser) {
      setUser(JSON.parse(storedUser))
    }
    setLoading(false)
  }, [])

  const login = async (email: string, password: string) => {
    // Simulate API call
    const users = JSON.parse(localStorage.getItem("users") || "[]")
    const foundUser = users.find((u: any) => u.email === email && u.password === password)

    if (foundUser) {
      const userData = {
        id: foundUser.id,
        email: foundUser.email,
        name: foundUser.name,
        role: foundUser.role,
      }
      setUser(userData)
      localStorage.setItem("user", JSON.stringify(userData))
    } else {
      throw new Error("Credenciales inválidas")
    }
  }

  const register = async (email: string, password: string, name: string) => {
    // Simulate API call
    const users = JSON.parse(localStorage.getItem("users") || "[]")

    if (users.find((u: any) => u.email === email)) {
      throw new Error("El email ya está registrado")
    }

    const newUser = {
      id: Date.now().toString(),
      email,
      password,
      name,
      role: "nutritionist" as const,
    }

    users.push(newUser)
    localStorage.setItem("users", JSON.stringify(users))

    const userData = {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
    }
    setUser(userData)
    localStorage.setItem("user", JSON.stringify(userData))
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("user")
  }

  const requestPasswordReset = async (email: string): Promise<string> => {
    const users = JSON.parse(localStorage.getItem("users") || "[]")
    const foundUser = users.find((u: any) => u.email === email)

    if (!foundUser) {
      throw new Error("No se encontró una cuenta con este email")
    }

    // Generate a 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString()

    // Store the reset code with expiration (10 minutes)
    const resetCodes = JSON.parse(localStorage.getItem("resetCodes") || "{}")
    resetCodes[email] = {
      code,
      expires: Date.now() + 10 * 60 * 1000, // 10 minutes
    }
    localStorage.setItem("resetCodes", JSON.stringify(resetCodes))

    return code // In production, this would be sent via email
  }

  const resetPassword = async (email: string, code: string, newPassword: string) => {
    const resetCodes = JSON.parse(localStorage.getItem("resetCodes") || "{}")
    const storedCode = resetCodes[email]

    if (!storedCode) {
      throw new Error("No se encontró una solicitud de restablecimiento para este email")
    }

    if (Date.now() > storedCode.expires) {
      delete resetCodes[email]
      localStorage.setItem("resetCodes", JSON.stringify(resetCodes))
      throw new Error("El código ha expirado. Por favor, solicita uno nuevo")
    }

    if (storedCode.code !== code) {
      throw new Error("Código de verificación inválido")
    }

    // Update password
    const users = JSON.parse(localStorage.getItem("users") || "[]")
    const userIndex = users.findIndex((u: any) => u.email === email)

    if (userIndex === -1) {
      throw new Error("Usuario no encontrado")
    }

    users[userIndex].password = newPassword
    localStorage.setItem("users", JSON.stringify(users))

    // Clean up used code
    delete resetCodes[email]
    localStorage.setItem("resetCodes", JSON.stringify(resetCodes))
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, requestPasswordReset, resetPassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
