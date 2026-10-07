"use client";

import type React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import {
  ClipboardCheck,
  Eye,
  EyeOff,
  HeartPulse,
  Utensils,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";

type UserType = "nutritionist" | "client";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [professionalLicense, setProfessionalLicense] = useState("");

  const [userType, setUserType] = useState<UserType>("nutritionist");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUserTypeChange = (type: UserType) => {
    setUserType(type);

    if (type === "client") {
      setProfessionalLicense("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    if (userType === "nutritionist" && !professionalLicense.trim()) {
      setError(
        "La cédula profesional es obligatoria para registrarse como nutriólogo",
      );
      return;
    }

    setLoading(true);

    try {
      await register(
        email,
        password,
        name,
        userType,
        userType === "nutritionist" ? professionalLicense.trim() : undefined,
      );

      toast({
        title: "Cuenta creada",
        description: "Tu cuenta se creó correctamente.",
      });

      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No fue posible crear la cuenta",
      );
      toast({
    title: "No fue posible registrarte",
    description:
      err instanceof Error
        ? err.message
        : "Ocurrió un error inesperado.",
    variant: "destructive",
  });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-muted/40 p-4 md:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-2xl border bg-background shadow-2xl lg:grid-cols-2">
          {/* LEFT - REGISTER */}
          <Card className="order-2 rounded-none border-0 shadow-none lg:order-1">
            <form
              onSubmit={handleSubmit}
              className="flex min-h-full flex-col justify-center"
            >
              <CardContent className="p-8 sm:p-10 xl:p-14">
                <div className="mb-7 space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight">
                    Crea tu cuenta
                  </h2>

                  <p className="text-sm text-muted-foreground">
                    Completa tus datos para comenzar con Nutri Track.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-5 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                  >
                    {error}
                  </div>
                )}

                {/* USER TYPE */}
                <div className="mb-6 space-y-2">
                  <Label>Tipo de cuenta</Label>

                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
                    <button
                      type="button"
                      onClick={() => handleUserTypeChange("nutritionist")}
                      disabled={loading}
                      className={`flex h-10 items-center justify-center gap-2 rounded-md text-sm font-medium transition-all ${userType === "nutritionist"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                      <HeartPulse className="h-4 w-4" />
                      Nutriólogo
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUserTypeChange("client")}
                      disabled={loading}
                      className={`flex h-10 items-center justify-center gap-2 rounded-md text-sm font-medium transition-all ${userType === "client"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                      <Users className="h-4 w-4" />
                      Cliente
                    </button>
                  </div>
                </div>

                {/* NAME */}
                <div className="mb-5 space-y-2">
                  <Label htmlFor="name">Nombre completo</Label>

                  <Input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Juan Pérez"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                    required
                    className="h-11"
                  />
                </div>

                {/* EMAIL */}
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

                {/* PROFESSIONAL LICENSE */}
                {userType === "nutritionist" && (
                  <div className="mb-5 space-y-2">
                    <Label htmlFor="professionalLicense">
                      Cédula profesional
                    </Label>

                    <Input
                      id="professionalLicense"
                      name="professionalLicense"
                      type="text"
                      placeholder="Ej. 12345678"
                      value={professionalLicense}
                      onChange={(e) => setProfessionalLicense(e.target.value)}
                      disabled={loading}
                      required
                      className="h-11"
                    />

                    <p className="text-xs text-muted-foreground">
                      Necesaria para validar tu registro como profesional de la
                      nutrición.
                    </p>
                  </div>
                )}

                {/* PASSWORD */}
                <div className="mb-5 space-y-2">
                  <Label htmlFor="password">Contraseña</Label>

                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      autoComplete="new-password"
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

                {/* CONFIRM PASSWORD */}
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmar contraseña</Label>

                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={loading}
                      required
                      className="h-11 pr-11"
                    />

                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      disabled={loading}
                      aria-label={
                        showConfirmPassword
                          ? "Ocultar confirmación"
                          : "Mostrar confirmación"
                      }
                      className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="mt-7 h-11 w-full"
                  disabled={loading}
                >
                  {loading ? "Creando cuenta..." : "Crear cuenta"}
                </Button>

                <p className="mt-6 text-center text-sm text-muted-foreground">
                  ¿Ya tienes una cuenta?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-primary hover:underline"
                  >
                    Inicia sesión aquí
                  </Link>
                </p>
              </CardContent>
            </form>
          </Card>

          {/* RIGHT - BRAND */}
          <Card className="order-1 hidden rounded-none border-0 bg-primary text-primary-foreground lg:flex lg:order-2">
            <CardContent className="flex h-full flex-col justify-between p-10 xl:p-14">
              <div className="space-y-8">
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

                <div className="max-w-md space-y-5 pt-8">
                  <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
                    Comienza a cuidar mejor.
                  </h1>

                  <p className="text-base leading-relaxed text-primary-foreground/80">
                    La plataforma integral para nutriólogos que transforma la
                    manera de cuidar a tus pacientes.
                  </p>
                </div>

                <div className="space-y-4 pt-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-foreground/10">
                      <HeartPulse className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="font-medium">Seguimiento personalizado</p>

                      <p className="text-sm text-primary-foreground/65">
                        Monitorea la evolución de tus pacientes.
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
                        Mantén toda la información organizada.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-foreground/10">
                      <ClipboardCheck className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="font-medium">Planes nutricionales</p>

                      <p className="text-sm text-primary-foreground/65">
                        Crea y administra planes personalizados.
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
        </div>
      </div>
    </main>
  );
}
