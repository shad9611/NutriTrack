import { api } from "@/lib/api";
import type { User } from "@/lib/auth-context";

export const usersService = {
  updateProfile(name: string): Promise<User> {
    return api.patch<User>("/users/me", { name });
  },

  updateAvatar(file: File): Promise<User> {
    const formData = new FormData();
    formData.append("avatar", file);
    return api.upload<User>("/users/me/avatar", formData);
  },

  changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    return api.patch<{ message: string }>("/users/me/password", {
      currentPassword,
      newPassword,
    });
  },

  deleteAccount(currentPassword: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>("/users/me", {
      body: JSON.stringify({ currentPassword }),
    });
  },
};
