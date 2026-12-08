
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { sessionStorage } from "./auth/session-storage";
import { authService } from "@/services/auth.service";
import { usersService } from "@/services/users.service";

export type UserRole = "nutritionist" | "client" | "admin";

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  professionalLicense?: string | null;
  professionalLicenseStatus?: "pending" | "verified" | "rejected" | null;
  status?: boolean;
  avatarUrl: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;

  login: (email: string, password: string) => Promise<void>;

  register: (
    email: string,
    password: string,
    name: string,
    userType: "nutritionist" | "client",
    professionalLicense?: string,
  ) => Promise<void>;

  logout: () => void;
  updateCurrentUser: (user: User) => void;
  updateProfile: (name: string) => Promise<User>;
  updateAvatar: (file: File) => Promise<User>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  deleteAccount: (currentPassword: string) => Promise<void>;

  requestPasswordReset: (email: string) => Promise<void>;

  resetPassword: (
    token: string,
    newPassword: string,
  ) => Promise<void>;
}

const DEMO_USER: User = {
  id: 1,
  name: "Nutriólogo Demo",
  email: "demo@nutritrack.local",
  role: "nutritionist",
  professionalLicense: "123456",
  professionalLicenseStatus: "verified",
  status: true,
  avatarUrl: null,
};

const DEMO_ACCESS_TOKEN = "demo-access-token";

const IS_DEMO_MODE =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  /*
   * Limpiar sesión
   */
  const clearSession = () => {
    sessionStorage.clear();
    setUser(null);
  };

  /*
   * Recuperar y validar sesión
   */
  useEffect(() => {
    const restoreSession = async () => {
      const accessToken = sessionStorage.getAccessToken();

      if (!accessToken) {
        setLoading(false);
        return;
      }

      try {
        if (IS_DEMO_MODE && accessToken === DEMO_ACCESS_TOKEN) {
          setUser(DEMO_USER);
          return;
        }
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  /*
   * Manejar sesión inválida
   */
  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();

      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener(
        "auth:unauthorized",
        handleUnauthorized,
      );
    };
  }, []);

  /*
   * LOGIN
   */
  const login = async (
    email: string,
    password: string,
  ): Promise<void> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    if (!password) {
      throw new Error("La contraseña es obligatoria");
    }

    if (IS_DEMO_MODE) {
      sessionStorage.setAccessToken(DEMO_ACCESS_TOKEN);

      setUser(DEMO_USER);

      return;
    }

    const authData = await authService.login(normalizedEmail, password);

    if (!authData?.accessToken || !authData?.user) {
      throw new Error(
        "La respuesta del servidor no contiene una sesión válida",
      );
    }

    sessionStorage.setAccessToken(authData.accessToken);

    setUser(authData.user);
  };

  /*
   * REGISTRO
   */
  const register = async (
    email: string,
    password: string,
    name: string,
    userType: "nutritionist" | "client",
    professionalLicense?: string,
  ): Promise<void> => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();
    const normalizedLicense = professionalLicense?.trim();

    if (!normalizedName) {
      throw new Error("El nombre completo es obligatorio");
    }

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    if (password.length < 6) {
      throw new Error(
        "La contraseña debe tener al menos 6 caracteres",
      );
    }

    if (userType === "nutritionist" && !normalizedLicense) {
      throw new Error(
        "La cédula profesional es obligatoria para registrarse como nutriólogo",
      );
    }

    if (userType === "client" && normalizedLicense) {
      throw new Error(
        "Los clientes no deben registrar una cédula profesional",
      );
    }

    const authData = await authService.register({
      name: normalizedName,
      email: normalizedEmail,
      password,
      role: userType,
      ...(userType === "nutritionist" ? { professionalLicense: normalizedLicense } : {}),
    });

    if (!authData?.accessToken || !authData?.user) {
      throw new Error(
        "La respuesta del servidor no contiene una sesión válida",
      );
    }

    sessionStorage.setAccessToken(authData.accessToken);

    setUser(authData.user);
  };

  /*
   * LOGOUT
   */
  const logout = () => {
    clearSession();
  };

  const updateCurrentUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const updateProfile = async (name: string) => {
    const updatedUser = await usersService.updateProfile(name);
    setUser(updatedUser);
    return updatedUser;
  };

  const updateAvatar = async (file: File) => {
    const updatedUser = await usersService.updateAvatar(file);
    setUser(updatedUser);
    return updatedUser;
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
  ) => {
    await usersService.changePassword(currentPassword, newPassword);
  };

  const deleteAccount = async (currentPassword: string) => {
    await usersService.deleteAccount(currentPassword);
    clearSession();
  };

  /*
   * SOLICITAR RECUPERACIÓN
   */
  const requestPasswordReset = async (
    email: string,
  ): Promise<void> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    await authService.requestPasswordReset(normalizedEmail);
  };

  /*
   * RESTABLECER CONTRASEÑA
   */
  const resetPassword = async (
    token: string,
    newPassword: string,
  ): Promise<void> => {
    if (!token) {
      throw new Error("El enlace de recuperación no es válido o ha expirado");
    }

    if (newPassword.length < 6) {
      throw new Error(
        "La contraseña debe tener al menos 6 caracteres",
      );
    }

    await authService.resetPassword(token, newPassword);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateCurrentUser,
        updateProfile,
        updateAvatar,
        changePassword,
        deleteAccount,
        requestPasswordReset,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
