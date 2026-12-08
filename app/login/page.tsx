"use client";

import type React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { Eye, EyeOff, HeartPulse, Utensils, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useEffect } from "react";

type UserType = "nutritionist" | "client";

export default function LoginPage() {
  const router = useRouter();
  const { login, user } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [userType, setUserType] = useState<UserType>("nutritionist");

  useEffect(() => {
    if (user) {
      router.replace(user.role === "client" ? "/patient/diets" : "/dashboard");
    }
  }, [router, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No fue posible iniciar sesión",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-muted/40 p-4 md:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-2xl border bg-background shadow-2xl lg:grid-cols-2">
          {/* LEFT - BRAND */}
          <Card className="hidden rounded-none border-0 bg-primary text-primary-foreground lg:flex">
            <CardContent className="flex h-full flex-col justify-between p-10 xl:p-14">
              <div className="space-y-8">
                {/* Logo */}
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-foreground/15">
                    <Utensils className="h-6 w-6" />
                  </div>

                  <div>
                    <p className="text-xl font-bold tracking-tight">
                      Nutri Track
                    </p>
                    <p className="text-xs text-primary-foreground/70">
                      Gestión nutricional
                    </p>
                  </div>
                </div>

                {/* Main message */}
                <div className="max-w-md space-y-5 pt-8">
                  <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
                    Cuidar mejor comienza con una mejor gestión.
                  </h1>

                  <p className="text-base leading-relaxed text-primary-foreground/80">
                    La plataforma integral para nutriólogos que transforma la
                    manera de cuidar a tus pacientes.
                  </p>
                </div>

                {/* Features */}
                <div className="space-y-4 pt-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-foreground/10">
                      <HeartPulse className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="font-medium">Seguimiento personalizado</p>
                      <p className="text-sm text-primary-foreground/65">
                        Mantén el control de la evolución de tus pacientes.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-foreground/10">
                      <Users className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="font-medium">Gestión de pacientes</p>
                      <p className="text-sm text-primary-foreground/65">
                        Toda la información en un solo lugar.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-foreground/10">
                      <Utensils className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="font-medium">Planes nutricionales</p>
                      <p className="text-sm text-primary-foreground/65">
                        Diseña y administra planes de alimentación.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-xs text-primary-foreground/50">
                © {new Date().getFullYear()} Nutri Track
              </p>
            </CardContent>
          </Card>

          {/* RIGHT - LOGIN */}
          <Card className="rounded-none border-0 shadow-none">
            <form
              onSubmit={handleSubmit}
              className="flex min-h-full flex-col justify-center"
            >
              <CardContent className="p-8 sm:p-10 xl:p-14">
                {/* Header */}
                <div className="mb-8 space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight">
                    ¡Bienvenido de nuevo!
                  </h2>

                  <p className="text-sm text-muted-foreground">
                    Ingresa a tu cuenta para continuar.
                  </p>
                </div>

                {/* User type */}
                <div className="mb-7 space-y-2">
                  <Label>Ingresar como</Label>

                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
                    <button
                      type="button"
                      onClick={() => setUserType("nutritionist")}
                      disabled={loading}
                      className={`flex h-10 items-center justify-center rounded-md text-sm font-medium transition-all ${
                        userType === "nutritionist"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <HeartPulse className="mr-2 h-4 w-4" />
                      Nutriólogo
                    </button>

                    <button
                      type="button"
                      onClick={() => setUserType("client")}
                      disabled={loading}
                      className={`flex h-10 items-center justify-center rounded-md text-sm font-medium transition-all ${
                        userType === "client"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Users className="mr-2 h-4 w-4" />
                      Cliente
                    </button>
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div
                    role="alert"
                    className="mb-5 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                  >
                    {error}
                  </div>
                )}

                {/* Email */}
                <div className="mb-5 space-y-2">
                  <Label htmlFor="email">Correo electrónico</Label>

                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="tu@email.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    required
                    className="h-11"
                  />
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Contraseña</Label>

                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </Link>
                  </div>

                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      required
                      className="h-11 pr-11"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={loading}
                      aria-label={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      aria-pressed={showPassword}
                      className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  className="mt-7 h-11 w-full"
                  disabled={loading}
                >
                  {loading ? "Iniciando sesión..." : "Iniciar sesión"}
                </Button>

                {/* Register */}
                <p className="mt-6 text-center text-sm text-muted-foreground">
                  ¿No tienes una cuenta?{" "}
                  <Link
                    href="/register"
                    className="font-semibold text-primary hover:underline"
                  >
                    Regístrate aquí
                  </Link>
                </p>
              </CardContent>
            </form>
          </Card>
        </div>
      </div>
    </main>
  );
}
