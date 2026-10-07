"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const activeTab = pathname.includes("/appearance")
    ? "appearance"
    : "profile";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Configuración</h1>

        <p className="mt-1 text-muted-foreground">
          Administra tu perfil y personaliza tu experiencia en NutriTrack.
        </p>
      </div>

      <Tabs value={activeTab}>
        <TabsList>
          <TabsTrigger value="profile" asChild>
            <Link href="/dashboard/settings/profile">
              Perfil
            </Link>
          </TabsTrigger>

          <TabsTrigger value="appearance" asChild>
            <Link href="/dashboard/settings/appearance">
              Apariencia
            </Link>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {children}
    </div>
  );
}