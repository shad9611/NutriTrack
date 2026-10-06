"use client";

import { usePathname, useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PatientTabsProps {
  patient: {
    id: number;
  };
}

export function PatientTabs({ patient }: PatientTabsProps) {
  const router = useRouter();
  const pathname = usePathname();

  const basePath = `/dashboard/patients/${patient.id}`;

  const getActiveTab = () => {
    if (pathname === `${basePath}/progress`) {
      return "progress";
    }

    if (pathname === `${basePath}/diet`) {
      return "diet";
    }

    if (pathname === `${basePath}/requirements`) {
      return "requirements";
    }

    if (pathname === `${basePath}/configuration`) {
      return "configuration";
    }

    return "overview";
  };

  const handleTabChange = (value: string) => {
    const routes: Record<string, string> = {
      overview: basePath,
      requirements: `${basePath}/requirements`,
      diet: `${basePath}/diet`,
      progress: `${basePath}/progress`,
      configuration: `${basePath}/configuration`,
    };

    router.push(routes[value]);
  };

  return (
    <Tabs
      value={getActiveTab()}
      onValueChange={handleTabChange}
      className="w-full"
    >
      <TabsList>
        <TabsTrigger value="overview">Información General</TabsTrigger>

        <TabsTrigger value="requirements">Requerimientos</TabsTrigger>

        <TabsTrigger value="diet">Plan Alimenticio</TabsTrigger>

        <TabsTrigger value="progress">Progreso</TabsTrigger>

        <TabsTrigger value="configuration">Configuracion</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
