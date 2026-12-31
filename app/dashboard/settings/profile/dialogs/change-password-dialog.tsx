"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";

import { api } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChangePasswordDialog({
  open,
  onOpenChange,
}: ChangePasswordDialogProps) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const passwordsMatch =
    newPassword.length > 0 &&
    newPassword === confirmation;

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmation("");
    setError("");
  };

  const handleOpenChange = (value: boolean) => {
    if (!value) {
      resetForm();
    }

    onOpenChange(value);
  };

  const handleSave = async () => {
    if (!currentPassword || !newPassword || !passwordsMatch) {
      return;
    }

    if (newPassword.length < 6) {
      setError("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setError("");
    setSaving(true);

    try {
      await api.patch<{ message: string }>("/users/me/password", {
        currentPassword,
        newPassword,
      });

      toast({
        title: "Contraseña actualizada",
        description: "Tu contraseña se actualizó correctamente.",
      });

      resetForm();
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible actualizar la contraseña.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" />
            Cambiar contraseña
          </DialogTitle>

          <DialogDescription>
            Introduce tu contraseña actual y crea una nueva contraseña segura.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <PasswordField
            id="current-password"
            label="Contraseña actual"
            value={currentPassword}
            onChange={setCurrentPassword}
            visible={showCurrent}
            onToggle={() => setShowCurrent((value) => !value)}
          />

          <PasswordField
            id="new-password"
            label="Nueva contraseña"
            value={newPassword}
            onChange={setNewPassword}
            visible={showNew}
            onToggle={() => setShowNew((value) => !value)}
          />

          <PasswordField
            id="password-confirmation"
            label="Confirmar nueva contraseña"
            value={confirmation}
            onChange={setConfirmation}
            visible={showConfirmation}
            onToggle={() =>
              setShowConfirmation((value) => !value)
            }
          />

          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <p className="font-medium">Recomendaciones</p>

            <ul className="mt-2 space-y-1 text-muted-foreground">
              <li>• Utiliza al menos 8 caracteres.</li>
              <li>• Combina mayúsculas y minúsculas.</li>
              <li>• Incluye al menos un número.</li>
              <li>• No utilices información personal.</li>
            </ul>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          {confirmation.length > 0 && !passwordsMatch && (
            <p className="text-sm text-destructive">
              Las contraseñas no coinciden.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => handleOpenChange(false)}
          >
            Cancelar
          </Button>

          <Button
            type="button"
            disabled={
              saving ||
              !currentPassword ||
              !newPassword ||
              !passwordsMatch
            }
            onClick={handleSave}
          >
            {saving ? "Guardando…" : "Cambiar contraseña"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
}: PasswordFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>

      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="pr-10"
        />

        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        >
          {visible ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </button>
      </div>
    </div>
  );
}