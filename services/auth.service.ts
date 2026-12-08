import { api } from "@/lib/api";
import type { User } from "@/lib/auth-context";

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: "nutritionist" | "client";
  professionalLicense?: string;
}

export const authService = {
  getCurrentUser(): Promise<User> {
    return api.get<User>("/auth/me");
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return api.post<AuthResponse>("/auth/login", { email, password });
  },

  register(input: RegisterInput): Promise<AuthResponse> {
    return api.post<AuthResponse>("/auth/register", input);
  },

  requestPasswordReset(email: string): Promise<void> {
    return api.post<void>("/auth/password-reset/request", { email });
  },

  resetPassword(token: string, newPassword: string): Promise<void> {
    return api.post<void>("/auth/password-reset/confirm", {
      token,
      newPassword,
    });
  },
};
