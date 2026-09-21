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
  id: string;
  email: string;
  name: string;
  role: UserRole;
  professionalLicense?: string;
}

interface StoredUser extends User {
  password: string;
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

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const users: StoredUser[] = JSON.parse(
      localStorage.getItem("users") || "[]",
    );

    const foundUser = users.find(
      (u) => u.email === email && u.password === password,
    );

    if (!foundUser) {
      throw new Error("Credenciales inválidas");
    }

    const userData: User = {
      id: foundUser.id,
      email: foundUser.email,
      name: foundUser.name,
      role: foundUser.role,
      professionalLicense: foundUser.professionalLicense,
    };

    setUser(userData);

    localStorage.setItem("user", JSON.stringify(userData));
  };

  const register = async (
    email: string,
    password: string,
    name: string,
    userType: "nutritionist" | "client",
    professionalLicense?: string,
  ) => {
    const users: StoredUser[] = JSON.parse(
      localStorage.getItem("users") || "[]",
    );

    const normalizedEmail = email.trim().toLowerCase();

    const normalizedName = name.trim();

    const normalizedLicense = professionalLicense?.trim();

    /*
     * Validaciones generales
     */

    if (!normalizedName) {
      throw new Error("El nombre completo es obligatorio");
    }

    if (!normalizedEmail) {
      throw new Error("El correo electrónico es obligatorio");
    }

    if (password.length < 6) {
      throw new Error("La contraseña debe tener al menos 6 caracteres");
    }

    /*
     * Validación de email duplicado
     */

    if (users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
      throw new Error("El email ya está registrado");
    }

    /*
     * Validación específica para nutriólogos
     */

    if (userType === "nutritionist" && !normalizedLicense) {
      throw new Error(
        "La cédula profesional es obligatoria para registrarse como nutriólogo",
      );
    }

    /*
     * Los clientes no deben registrar cédula
     */

    if (userType === "client" && normalizedLicense) {
      throw new Error("Los clientes no deben registrar una cédula profesional");
    }

    /*
     * Crear usuario
     */

    const newUser: StoredUser = {
      id: Date.now().toString(),
      email: normalizedEmail,
      password,
      name: normalizedName,
      role: userType,
      ...(userType === "nutritionist" && normalizedLicense
        ? {
            professionalLicense: normalizedLicense,
          }
        : {}),
    };

    users.push(newUser);

    localStorage.setItem("users", JSON.stringify(users));

    /*
     * Datos públicos de la sesión
     *
     * Nunca guardamos la contraseña
     * dentro de `user`.
     */

    const userData: User = {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
      professionalLicense: newUser.professionalLicense,
    };

    setUser(userData);

    localStorage.setItem("user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  const requestPasswordReset = async (email: string): Promise<string> => {
    const users: StoredUser[] = JSON.parse(
      localStorage.getItem("users") || "[]",
    );

    const normalizedEmail = email.trim().toLowerCase();

    const foundUser = users.find(
      (user) => user.email.toLowerCase() === normalizedEmail,
    );

    if (!foundUser) {
      throw new Error("No se encontró una cuenta con este email");
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();

    const resetCodes = JSON.parse(localStorage.getItem("resetCodes") || "{}");

    resetCodes[normalizedEmail] = {
      code,
      expires: Date.now() + 10 * 60 * 1000,
    };

    localStorage.setItem("resetCodes", JSON.stringify(resetCodes));

    return code;
  };

  const resetPassword = async (
    email: string,
    code: string,
    newPassword: string,
  ) => {
    const normalizedEmail = email.trim().toLowerCase();

    const resetCodes = JSON.parse(localStorage.getItem("resetCodes") || "{}");

    const storedCode = resetCodes[normalizedEmail];

    if (!storedCode) {
      throw new Error(
        "No se encontró una solicitud de restablecimiento para este email",
      );
    }

    if (Date.now() > storedCode.expires) {
      delete resetCodes[normalizedEmail];

      localStorage.setItem("resetCodes", JSON.stringify(resetCodes));

      throw new Error("El código ha expirado. Por favor, solicita uno nuevo");
    }

    if (storedCode.code !== code) {
      throw new Error("Código de verificación inválido");
    }

    if (newPassword.length < 6) {
      throw new Error("La contraseña debe tener al menos 6 caracteres");
    }

    const users: StoredUser[] = JSON.parse(
      localStorage.getItem("users") || "[]",
    );

    const userIndex = users.findIndex(
      (user) => user.email.toLowerCase() === normalizedEmail,
    );

    if (userIndex === -1) {
      throw new Error("Usuario no encontrado");
    }

    users[userIndex].password = newPassword;

    localStorage.setItem("users", JSON.stringify(users));

    delete resetCodes[normalizedEmail];

    localStorage.setItem("resetCodes", JSON.stringify(resetCodes));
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
