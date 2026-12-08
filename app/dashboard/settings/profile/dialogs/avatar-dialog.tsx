"use client";

import { useEffect, useState } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
import Image from "next/image";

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
  onSave: (file: File) => Promise<void>;
}

export function AvatarDialog({
  open,
  onOpenChange,
  onSave,
}: AvatarDialogProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
      setPreview(null);
      setFile(null);
      setError(null);
    }
  }, [open, preview]);

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      handleRemove();
      setError("Selecciona una imagen JPG, PNG o WebP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      handleRemove();
      setError("La imagen no puede superar los 5 MB.");
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }

      return url;
    });
    setFile(file);
    setError(null);
  };

  const handleRemove = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    setPreview(null);
    setFile(null);
  };

  const handleSave = async () => {
    if (!file) return;

    setSaving(true);
    setError(null);
    try {
      await onSave(file);
      onOpenChange(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No fue posible guardar la imagen.",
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
              <Image
                src={preview}
                alt="Vista previa"
                width={160}
                height={160}
                unoptimized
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

          <p className="text-center text-xs text-muted-foreground">
            JPG, PNG o WebP. Tamaño máximo de 5 MB.
          </p>
          {error && (
            <p className="text-center text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>

          <Button
            type="button"
            disabled={!file || saving}
            onClick={handleSave}
          >
            {saving ? "Guardando..." : "Guardar foto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}