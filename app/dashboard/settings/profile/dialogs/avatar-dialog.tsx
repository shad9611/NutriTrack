"use client";

import { useEffect, useState } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";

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

interface AvatarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AvatarDialog({
  open,
  onOpenChange,
}: AvatarDialogProps) {
  const { updateUser } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setError("");
      setPreview((current) => {
        if (current) {
          URL.revokeObjectURL(current);
        }

        return null;
      });
    }
  }, [open]);

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Selecciona un archivo de imagen válido (JPG, PNG o WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen no debe superar los 5 MB.");
      return;
    }

    setError("");
    setSelectedFile(file);

    const url = URL.createObjectURL(file);

    setPreview((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }

      return url;
    });
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setError("");
    setPreview((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }

      return null;
    });
  };

  const handleSave = async () => {
    if (!selectedFile) {
      return;
    }

    setError("");
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("avatar", selectedFile);

      const updated = await api.post<{ avatarUrl: string | null }>(
        "/users/me/avatar",
        formData,
      );

      updateUser({ avatarUrl: updated.avatarUrl });

      toast({
        title: "Foto actualizada",
        description: "Tu foto de perfil se actualizó correctamente.",
      });

      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible actualizar la foto de perfil.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Foto de perfil</DialogTitle>

          <DialogDescription>
            Selecciona una imagen para utilizarla como foto de perfil.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-4">
          <div className="flex size-40 items-center justify-center overflow-hidden rounded-full border-4 border-border bg-primary/10 text-primary">
            {preview ? (
              <img
                src={preview}
                alt="Vista previa"
                className="size-full object-cover"
              />
            ) : (
              <Camera className="size-16" />
            )}
          </div>

          <div className="flex gap-2">
            <label
              htmlFor="avatar-upload"
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <ImagePlus className="mr-2 size-4" />
              Seleccionar imagen
            </label>

            <input
              id="avatar-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />

            {preview && (
              <Button
                type="button"
                variant="outline"
                onClick={handleRemove}
              >
                <Trash2 className="mr-2 size-4" />
                Quitar
              </Button>
            )}
          </div>

          {error && (
            <p role="alert" className="text-center text-sm text-destructive">
              {error}
            </p>
          )}

          <p className="text-center text-xs text-muted-foreground">
            JPG, PNG o WebP. Tamaño máximo de 5 MB.
          </p>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>

          <Button
            type="button"
            disabled={!selectedFile || saving}
            onClick={handleSave}
          >
            {saving ? "Guardando…" : "Guardar foto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}