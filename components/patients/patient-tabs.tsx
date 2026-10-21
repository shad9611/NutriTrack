
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PatientTabsProps {
  patient: {
    id: string | number;
  };
}

export function PatientTabs({ patient }: PatientTabsProps) {
  const pathname = usePathname();

  const basePath = `/dashboard/patients/${patient.id}`;

  const routes: Record<string, string> = {
    overview: basePath,
    requirements: `${basePath}/requirements`,
    diet: `${basePath}/diet`,
    progress: `${basePath}/progress`,
    configuration: `${basePath}/configuration`,
  };

  const activeTab =
    pathname === routes.progress
      ? "progress"
      : pathname === routes.diet
        ? "diet"
        : pathname === routes.requirements
          ? "requirements"
          : pathname === routes.configuration
            ? "configuration"
            : "overview";

  return (
    <Tabs
      value={activeTab}
      className="w-full"
    >
      <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
        <TabsTrigger value="overview" asChild>
          <Link href={routes.overview}>Información general</Link>
        </TabsTrigger>
        <TabsTrigger value="requirements" asChild>
          <Link href={routes.requirements}>Requerimientos</Link>
        </TabsTrigger>
        <TabsTrigger value="diet" asChild>
          <Link href={routes.diet}>Plan alimenticio</Link>
        </TabsTrigger>
        <TabsTrigger value="progress" asChild>
          <Link href={routes.progress}>Progreso</Link>
        </TabsTrigger>
        <TabsTrigger value="configuration" asChild>
          <Link href={routes.configuration}>Configuración</Link>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
