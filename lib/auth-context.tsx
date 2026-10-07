"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";

type UserRole = "nutritionist" | "client" | "admin";

interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  professionalLicense?: string | null;
  professionalLicenseStatus?: "pending" | "verified" | "rejected" | null;
  status?: boolean;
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
};

const DEMO_ACCESS_TOKEN = "demo-access-token";

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  /*
   * Recuperar sesión
   */
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user");
      const accessToken = localStorage.getItem("accessToken");

      if (storedUser && accessToken) {
        setUser(JSON.parse(storedUser));
      } else {
        localStorage.removeItem("user");
        localStorage.removeItem("accessToken");
      }
    } catch {
      localStorage.removeItem("user");
      localStorage.removeItem("accessToken");
    } finally {
      setLoading(false);
    }
  }, []);

  /*
   * LOGIN
   */
  const login = async (email: string, password: string): Promise<void> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    if (!password) {
      throw new Error("La contraseña es obligatoria");
    }

    if (IS_DEMO_MODE) {
      setUser(DEMO_USER);

      localStorage.setItem("accessToken", DEMO_ACCESS_TOKEN);

      localStorage.setItem("user", JSON.stringify(DEMO_USER));

      return;
    }

    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: normalizedEmail,
        password,
      }),
    });

    const { data } = await response.json();

    if (!response.ok) {
      throw new Error(
        Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Credenciales inválidas",
      );
    }

    const authData = data as AuthResponse;

    if (!authData?.accessToken || !authData?.user) {
      throw new Error(
        "La respuesta del servidor no contiene una sesión válida",
      );
    }

    /*
     * Guardamos JWT
     */
    localStorage.setItem("accessToken", authData.accessToken);

    /*
     * Guardamos solamente información pública
     * del usuario.
     */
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
      throw new Error("La contraseña debe tener al menos 6 caracteres");
    }

    if (userType === "nutritionist" && !normalizedLicense) {
      throw new Error(
        "La cédula profesional es obligatoria para registrarse como nutriólogo",
      );
    }

    if (userType === "client" && normalizedLicense) {
      throw new Error("Los clientes no deben registrar una cédula profesional");
    }

    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: normalizedName,
        email: normalizedEmail,
        password,
        role: userType,
        ...(userType === "nutritionist"
          ? {
              professionalLicense: normalizedLicense,
            }
          : {}),
      }),
    });

    const { data } = await response.json();

    if (!response.ok) {
      throw new Error(
        Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "No fue posible crear la cuenta",
      );
    }

    const authData = data as AuthResponse;

    if (!authData.accessToken || !authData.user) {
      throw new Error(
        "La respuesta del servidor no contiene una sesión válida",
      );
    }

    /*
     * El registro también inicia sesión
     */
    localStorage.setItem("accessToken", authData.accessToken);

    localStorage.setItem("user", JSON.stringify(authData.user));

    setUser(authData.user);
  };

  /*
   * LOGOUT
   */
  const logout = () => {
    setUser(null);

    localStorage.removeItem("user");
    localStorage.removeItem("accessToken");
  };

  /*
   * SOLICITAR RECUPERACIÓN
   */
  const requestPasswordReset = async (email: string): Promise<string> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    const response = await fetch(`${API_URL}/auth/password-reset/request`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: normalizedEmail,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "No fue posible solicitar el restablecimiento",
      );
    }

    return data.code;
  };

  /*
   * RESTABLECER CONTRASEÑA
   */
  const resetPassword = async (
    email: string,
    code: string,
    newPassword: string,
  ) => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    if (!code) {
      throw new Error("El código de verificación es obligatorio");
    }

    if (newPassword.length < 6) {
      throw new Error("La contraseña debe tener al menos 6 caracteres");
    }

    const response = await fetch(`${API_URL}/auth/password-reset/confirm`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: normalizedEmail,
        code,
        newPassword,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "No fue posible restablecer la contraseña",
      );
    }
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
