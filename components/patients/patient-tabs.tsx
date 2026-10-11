
"use client";

import { usePathname, useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PatientTabsProps {
  patient: {
    id: string | number;
  };
}

export function PatientTabs({ patient }: PatientTabsProps) {
  const router = useRouter();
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
      onValueChange={(value) => {
        const route = routes[value];

        if (route) {
          router.push(route);
        }
      }}
      className="w-full"
    >
      <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
        <TabsTrigger value="overview">Información general</TabsTrigger>
        <TabsTrigger value="requirements">Requerimientos</TabsTrigger>
        <TabsTrigger value="diet">Plan alimenticio</TabsTrigger>
        <TabsTrigger value="progress">Progreso</TabsTrigger>
        <TabsTrigger value="configuration">Configuración</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

