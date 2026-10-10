
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "./api";



type UserRole = "nutritionist" | "client" | "admin";

interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  professionalLicense?: string | null;
  professionalLicenseStatus?: "pending" | "verified" | "rejected" | null;
  status?: boolean;
  avatarKey: string | null
}

interface AuthResponse {
  accessToken: string;
  user: User;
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

  requestPasswordReset: (email: string) => Promise<string>;

  resetPassword: (
    email: string,
    code: string,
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
  avatarKey: 'https://lh3.googleusercontent.com/a/ACg8ocITXBeD4JMc_q2gIQ5JF9lyq2VNLs06WQo6LhLk_55yhxknQ2g=s192-c-mo'
};

const DEMO_ACCESS_TOKEN = "demo-access-token";

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  /*
   * Limpiar sesión
   */
  const clearSession = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("accessToken");
    setUser(null);
  };

  /*
   * Recuperar y validar sesión
   */
  useEffect(() => {
    const restoreSession = async () => {
      const accessToken = localStorage.getItem("accessToken");

      if (!accessToken) {
        
        localStorage.removeItem("user");
        setLoading(false);
        return;
      }

      try {
        const currentUser = await api.get<User>("/auth/me");

        localStorage.setItem("user", JSON.stringify(currentUser));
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
      localStorage.setItem("accessToken", DEMO_ACCESS_TOKEN);
      localStorage.setItem("user", JSON.stringify(DEMO_USER));

      setUser(DEMO_USER);

      return;
    }

    const authData = await api.post<AuthResponse>("/auth/login", {
      email: normalizedEmail,
      password,
    });

    if (!authData?.accessToken || !authData?.user) {
      throw new Error(
        "La respuesta del servidor no contiene una sesión válida",
      );
    }

    localStorage.setItem("accessToken", authData.accessToken);
    localStorage.setItem("user", JSON.stringify(authData.user));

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

    const authData = await api.post<AuthResponse>("/auth/register", {
      name: normalizedName,
      email: normalizedEmail,
      password,
      role: userType,
      ...(userType === "nutritionist"
        ? {
          professionalLicense: normalizedLicense,
        }
        : {}),
    });

    if (!authData?.accessToken || !authData?.user) {
      throw new Error(
        "La respuesta del servidor no contiene una sesión válida",
      );
    }

    localStorage.setItem("accessToken", authData.accessToken);
    localStorage.setItem("user", JSON.stringify(authData.user));

    setUser(authData.user);
  };

  /*
   * LOGOUT
   */
  const logout = () => {
    clearSession();
  };

  /*
   * SOLICITAR RECUPERACIÓN
   */
  const requestPasswordReset = async (
    email: string,
  ): Promise<string> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    return api.post<string>("/auth/password-reset/request", {
      email: normalizedEmail,
    });
  };

  /*
   * RESTABLECER CONTRASEÑA
   */
  const resetPassword = async (
    email: string,
    code: string,
    newPassword: string,
  ): Promise<void> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    if (!code) {
      throw new Error("El código de verificación es obligatorio");
    }

    if (newPassword.length < 6) {
      throw new Error(
        "La contraseña debe tener al menos 6 caracteres",
      );
    }

    await api.post("/auth/password-reset/confirm", {
      email: normalizedEmail,
      code,
      newPassword,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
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
