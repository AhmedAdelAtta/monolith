import type {
  ApiErrorResponse,
  ApiResponse,
  AuthSession,
  Category,
  LoginInput,
  MediaAsset,
  Project,
  SiteSectionEntry,
} from "../types/api";

const API_BASE = "/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions extends RequestInit {
  csrfToken?: string;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { csrfToken, ...requestOptions } = options;

  const headers = new Headers(requestOptions.headers);

  headers.set("Accept", "application/json");

  if (requestOptions.body && !(requestOptions.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (csrfToken) {
    headers.set("X-CSRF-Token", csrfToken);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...requestOptions,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const payload = (await response
      .json()
      .catch(() => null)) as ApiErrorResponse | null;

    throw new ApiError(
      response.status,
      payload?.error?.code ?? "REQUEST_FAILED",
      payload?.error?.message ?? "The request could not be completed.",
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  auth: {
    login(input: LoginInput) {
      return request<AuthSession>("/auth/login", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },

    async me(): Promise<AuthSession | null> {
      try {
        return await request<AuthSession>("/auth/me");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }

        throw error;
      }
    },

    logout(csrfToken: string) {
      return request<{ success: boolean }>("/auth/logout", {
        method: "POST",
        csrfToken,
      });
    },
  },

  projects: {
    async list() {
      const response = await request<ApiResponse<Project[]>>("/admin/projects");

      return response.data;
    },
  },

  categories: {
    async list() {
      const response =
        await request<ApiResponse<Category[]>>("/admin/categories");

      return response.data;
    },
  },

  media: {
    async list() {
      const response = await request<ApiResponse<MediaAsset[]>>("/admin/media");

      return response.data;
    },
  },

  site: {
    async list() {
      const response =
        await request<ApiResponse<SiteSectionEntry[]>>("/admin/site");

      return response.data;
    },
  },
};
