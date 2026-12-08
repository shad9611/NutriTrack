"use client";

import type React from "react";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Settings,
  LineChart,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Utensils,
  UtensilsCrossed,
  Users,
  X,
  LayoutDashboard,
  Tags
} from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Pacientes",
    href: "/dashboard/patients",
    icon: Users,
  },
  {
    name: "Planes Alimenticios",
    href: "/dashboard/diets",
    icon: UtensilsCrossed,
  },
  {
    name: "Catálogo nutricional",
    href: "/dashboard/catalog",
    icon: Tags,
  },
  {
    name: "Historial de Comidas",
    href: "/dashboard/meal-history",
    icon: BookOpen,
  },
  {
    name: "Reportes",
    href: "/dashboard/reports",
    icon: LineChart,
  },
  {
    name: "Configuracion",
    href: "/dashboard/settings",
    icon: Settings,
  }
];

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();

  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (user?.role === "client") router.replace("/patient/diets");
  }, [router, user]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleNavigation = () => {
    setSidebarOpen(false);
  };

  const isNavigationItemActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50",
          "bg-card border-r border-border",
          "transform transition-all duration-200 ease-in-out",
          "w-64",
          "lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          sidebarCollapsed ? "lg:w-20" : "lg:w-64",
        )}
      >
        <div className="flex h-full flex-col">
          {/* Header / Logo */}
          <div
            className={cn(
              "shrink-0 border-b border-border",
              sidebarCollapsed
                ? "flex flex-col items-center"
                : "flex h-16 items-center gap-3 px-4",
            )}
          >
            {/* Logo */}
            <div
              className={cn(
                "flex items-center",
                sidebarCollapsed ? "h-16 justify-center" : "gap-3",
              )}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary">
                <Utensils className="h-5 w-5 text-primary-foreground" />
              </div>

              {!sidebarCollapsed && (
                <span className="text-xl font-bold whitespace-nowrap">
                  NutriTrack
                </span>
              )}
            </div>

            {/* Collapse button */}
            <div
              className={cn(
                "hidden lg:flex",
                sidebarCollapsed
                  ? "h-12 items-center justify-center"
                  : "ml-auto items-center",
              )}
            >
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarCollapsed((previous) => !previous)}
                title={sidebarCollapsed ? "Expandir menú" : "Contraer menú"}
                aria-label={
                  sidebarCollapsed ? "Expandir menú" : "Contraer menú"
                }
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-5 w-5" />
                ) : (
                  <PanelLeftClose className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navigation.map((item) => {
              const isActive = isNavigationItemActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={sidebarCollapsed ? item.name : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center rounded-lg",
                    "py-2.5 text-sm font-medium",
                    "transition-colors",
                    sidebarCollapsed ? "justify-center px-2" : "gap-3 px-3",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                  onClick={handleNavigation}
                >
                  <item.icon className="h-5 w-5 shrink-0" />

                  {!sidebarCollapsed && (
                    <span className="truncate">{item.name}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User section */}
          <div
            className={cn(
              "border-t border-border space-y-2",
              sidebarCollapsed ? "p-2" : "p-4",
            )}
          >
            {/* User information */}
            <div
              className={cn(
                "flex items-center",
                sidebarCollapsed ? "justify-center" : "gap-3 px-2 py-1.5",
              )}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
                title={user?.name}
              >
                {user?.name?.charAt(0).toUpperCase()}
              </div>

              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{user?.name}</p>

                  <p className="truncate text-xs text-muted-foreground">
                    {user?.email}
                  </p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div
              className={cn(
                "flex gap-2",
                sidebarCollapsed ? "flex-col" : "flex-row",
              )}
            >
              {/* Theme */}
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "bg-transparent",
                  sidebarCollapsed ? "w-full" : "flex-1",
                )}
                onClick={toggleTheme}
                title={
                  theme === "dark"
                    ? "Cambiar a modo claro"
                    : "Cambiar a modo oscuro"
                }
                aria-label={
                  theme === "dark"
                    ? "Cambiar a modo claro"
                    : "Cambiar a modo oscuro"
                }
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}

                {!sidebarCollapsed && (
                  <span className="ml-2">
                    {theme === "dark" ? "Claro" : "Oscuro"}
                  </span>
                )}
              </Button>

              {/* Logout */}
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "bg-transparent",
                  sidebarCollapsed ? "w-full" : "flex-1",
                )}
                onClick={handleLogout}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut className="h-4 w-4" />

                {!sidebarCollapsed && <span className="ml-2">Salir</span>}
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {IS_DEMO_MODE && (
        <div className="fixed bottom-4 right-4 z-[100]">
          <div className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium shadow-lg">
            Modo demo
          </div>
        </div>
      )}

      {/* Main content */}
      <div
        className={cn(
          "min-h-screen transition-all duration-200",
          sidebarCollapsed ? "lg:pl-20" : "lg:pl-64",
        )}
      >
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-card px-4 lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen((previous) => !previous)}
            aria-label={sidebarOpen ? "Cerrar menú" : "Abrir menú"}
          >
            {sidebarOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </Button>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Utensils className="h-4 w-4 text-primary-foreground" />
            </div>

            <span className="text-lg font-bold">NutriTrack</span>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
