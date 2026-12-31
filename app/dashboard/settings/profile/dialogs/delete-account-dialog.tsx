"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Trash2 } from "lucide-react";

import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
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

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DELETE_CONFIRMATION = "ELIMINAR";

export function DeleteAccountDialog({
  open,
  onOpenChange,
}: DeleteAccountDialogProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const [confirmation, setConfirmation] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const canDelete =
    confirmation === DELETE_CONFIRMATION && currentPassword.length > 0;

  const handleDelete = async () => {
    if (!canDelete) {
      return;
    }

    setError("");
    setDeleting(true);

    try {
      await api.delete<{ message: string }>("/users/me", {
        currentPassword,
      });

      toast({
        title: "Cuenta eliminada",
        description: "Tu cuenta fue eliminada correctamente.",
      });

      setConfirmation("");
      setCurrentPassword("");
      onOpenChange(false);
      logout();
      router.push("/login");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible eliminar la cuenta.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenChange = (value: boolean) => {
    if (!value) {
      setConfirmation("");
      setCurrentPassword("");
      setError("");
    }

    onOpenChange(value);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="size-5" />
          </div>

          <DialogTitle>Eliminar cuenta</DialogTitle>

          <DialogDescription>
            Esta acción es permanente y no se puede deshacer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <p className="text-sm font-medium">
              ¿Qué ocurrirá si eliminas tu cuenta?
            </p>

            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              <li>• Se cerrará tu sesión.</li>
              <li>• Tu cuenta dejará de estar disponible.</li>
              <li>• Los datos asociados podrán ser eliminados.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <Label htmlFor="delete-current-password">
              Contraseña actual
            </Label>

            <Input
              id="delete-current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              disabled={deleting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="delete-confirmation">
              Escribe <strong>ELIMINAR</strong> para continuar
            </Label>

            <Input
              id="delete-confirmation"
              value={confirmation}
              onChange={(event) =>
                setConfirmation(event.target.value)
              }
              placeholder="ELIMINAR"
              autoComplete="off"
              disabled={deleting}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={deleting}
            onClick={() => handleOpenChange(false)}
          >
            Cancelar
          </Button>

          <Button
            type="button"
            variant="destructive"
            disabled={!canDelete || deleting}
            onClick={handleDelete}
          >
            <Trash2 className="mr-2 size-4" />
            {deleting ? "Eliminando…" : "Eliminar cuenta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}