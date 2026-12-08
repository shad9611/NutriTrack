"use client";

import { useState } from "react";
import {
  Camera,
  Check,
  KeyRound,
  Mail,
  Trash2,
  User,
  UserRound,
} from "lucide-react";
import Image from "next/image";

import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { AvatarDialog } from "./dialogs/avatar-dialog";
import { ChangePasswordDialog } from "./dialogs/change-password-dialog";
import { DeleteAccountDialog } from "./dialogs/delete-account-dialog";

export function ProfileSettings() {
  const {
    user,
    updateProfile,
    updateAvatar,
    changePassword,
    deleteAccount,
  } = useAuth();

  const [name, setName] = useState(user?.name ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const isNutritionist = user?.role === "nutritionist";

  const handleSavePersonalInformation = async () => {
    setSavingProfile(true);
    setProfileError(null);
    try {
      const updatedUser = await updateProfile(name);
      setName(updatedUser.name);
    } catch (saveError) {
      setProfileError(
        saveError instanceof Error
          ? saveError.message
          : "No fue posible guardar el perfil.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Perfil</h2>

          <p className="mt-1 text-muted-foreground">
            Administra tu información personal, profesional y de seguridad.
          </p>
        </div>

        {/* Profile */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              {/* Avatar */}
              <div className="relative mx-auto sm:mx-0">
                <div className="relative flex size-28 items-center justify-center overflow-hidden rounded-full border-4 border-background bg-primary/10 text-primary shadow-sm">
                  {user?.avatarUrl ? (
                    <Image
                      src={user.avatarUrl}
                      alt={`Foto de ${user.name}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <UserRound className="size-14" />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setAvatarDialogOpen(true)}
                  className="absolute bottom-0 right-0 flex size-9 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                  aria-label="Cambiar foto de perfil"
                >
                  <Camera className="size-4" />
                </button>
              </div>

              {/* User */}
              <div className="flex-1 text-center sm:text-left">
                <h3 className="text-xl font-semibold">
                  {user?.name ?? "Usuario"}
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  {user?.email}
                </p>

                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                    {isNutritionist ? "Nutriólogo" : "Paciente"}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600 dark:text-green-400">
                    <Check className="size-3" />
                    Cuenta activa
                  </span>
                </div>
              </div>

              <div className="flex justify-center sm:self-end">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setAvatarDialogOpen(true)}
                >
                  <Camera className="mr-2 size-4" />
                  Cambiar foto
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personal information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="size-5 text-primary" />
              Información personal
            </CardTitle>

            <p className="text-sm text-muted-foreground">
              Mantén actualizados tus datos personales.
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre completo</Label>

                <Input
                  id="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Nombre completo"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>

                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="email"
                    value={user?.email ?? ""}
                    disabled
                    className="pl-9"
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  El correo electrónico no puede modificarse desde aquí.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Tipo de cuenta</Label>

                <Input
                  value={isNutritionist ? "Nutriólogo" : "Paciente"}
                  disabled
                />
              </div>
            </div>


            {profileError && (
              <p className="text-sm text-destructive" role="alert">
                {profileError}
              </p>
            )}

            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleSavePersonalInformation}
                disabled={savingProfile || !name.trim() || name.trim() === user?.name}
              >
                {savingProfile ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Professional information */}
        {isNutritionist && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="size-5 text-primary" />
                Información profesional
              </CardTitle>

              <p className="text-sm text-muted-foreground">
                Datos profesionales registrados en la cuenta.
              </p>
            </CardHeader>

            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="license">Cédula profesional</Label>
                <Input
                  id="license"
                  value={user?.professionalLicense ?? ""}
                  readOnly
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Security */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-5 text-primary" />
              Seguridad
            </CardTitle>

            <p className="text-sm text-muted-foreground">
              Protege tu cuenta y administra tu contraseña.
            </p>
          </CardHeader>

          <CardContent>
            <div className="flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">Contraseña</p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Cambia tu contraseña para mantener tu cuenta segura.
                </p>
              </div>

              <Button
                variant="outline"
                type="button"
                onClick={() => setPasswordDialogOpen(true)}
              >
                <KeyRound className="mr-2 size-4" />
                Cambiar contraseña
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Danger zone */}
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="size-5" />
              Zona de peligro
            </CardTitle>

            <p className="text-sm text-muted-foreground">
              Estas acciones pueden afectar permanentemente tu cuenta.
            </p>
          </CardHeader>

          <CardContent>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">Eliminar cuenta</p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Elimina permanentemente tu cuenta y todos los datos
                  asociados.
                </p>
              </div>

              <Button
                variant="destructive"
                type="button"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="mr-2 size-4" />
                Eliminar cuenta
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <AvatarDialog
        open={avatarDialogOpen}
        onOpenChange={setAvatarDialogOpen}
        onSave={async (file) => {
          await updateAvatar(file);
        }}
      />

      <ChangePasswordDialog
        open={passwordDialogOpen}
        onOpenChange={setPasswordDialogOpen}
        onSave={changePassword}
      />

      <DeleteAccountDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onDelete={async (currentPassword) => {
          await deleteAccount(currentPassword);
          window.location.assign("/login");
        }}
      /> 
    </>
  );
}