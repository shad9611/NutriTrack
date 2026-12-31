import { ApiError } from "./apiError";

const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

type ApiResponse<T> =
  | {
    success: true;
    data: T;
  }
  | {
    success: false;
    message?: string | string[];
  };

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const accessToken = localStorage.getItem("accessToken");

  const headers = new Headers(options?.headers);

  const isFormData =
    typeof FormData !== "undefined" && options?.body instanceof FormData;

  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    window.dispatchEvent(new Event("auth:unauthorized"));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const body = (await response.json().catch(() => undefined)) as
    | ApiResponse<T>
    | undefined;

  if (!response.ok || !body || !body.success) {
    const message =
      body && "message" in body
        ? body.message
        : "No fue posible comunicarse con el servidor";

    const errorMessage = Array.isArray(message)
      ? message.join(", ")
      : message ?? "No fue posible comunicarse con el servidor";

    throw new ApiError(errorMessage, response.status);
  }

  return body.data;
}

export const api = {
  get<T>(path: string, options?: RequestInit): Promise<T> {
    return request<T>(path, {
      ...options,
      method: "GET",
    });
  },

  post<T>(path: string, body?: unknown, options?: RequestInit): Promise<T> {
    const isFormData =
      typeof FormData !== "undefined" && body instanceof FormData;

    return request<T>(path, {
      ...options,
      method: "POST",
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
    });
  },

  put<T>(path: string, body?: unknown, options?: RequestInit): Promise<T> {
    return request<T>(path, {
      ...options,
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  patch<T>(path: string, body?: unknown, options?: RequestInit): Promise<T> {
    return request<T>(path, {
      ...options,
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  delete<T>(
    path: string,
    body?: unknown,
    options?: RequestInit,
  ): Promise<T> {
    return request<T>(path, {
      ...options,
      method: "DELETE",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },
};
