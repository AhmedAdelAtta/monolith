import type {
  ApiErrorResponse,
  ApiErrorDetail,
  ApiResponse,
  AuthSession,
  Category,
  CategoryInput,
  LoginInput,
  MediaAsset,
  MediaUsage,
  Project,
  ProjectInput,
  ReorderItem,
  SiteSectionEntry,
  SiteDocument,
  SiteSection,
} from "../types/api";

const API_BASE = "/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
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
      payload?.error?.details ?? [],
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function read<T>(path: string): Promise<T> {
  const response = await request<ApiResponse<T>>(path);
  return response.data;
}

async function write<T>(
  path: string,
  method: string,
  input: unknown,
  csrfToken: string,
): Promise<T> {
  const response = await request<ApiResponse<T>>(path, {
    method,
    csrfToken,
    body: input instanceof FormData ? input : JSON.stringify(input),
  });

  return response.data;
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
    list() {
      return read<Project[]>("/admin/projects");
    },

    get(id: string) {
      return read<Project>(`/admin/projects/${encodeURIComponent(id)}`);
    },

    create(input: ProjectInput, csrfToken: string) {
      return write<Project>("/admin/projects", "POST", input, csrfToken);
    },

    update(id: string, input: ProjectInput, csrfToken: string) {
      return write<Project>(
        `/admin/projects/${encodeURIComponent(id)}`,
        "PUT",
        input,
        csrfToken,
      );
    },

    remove(id: string, csrfToken: string) {
      return request<void>(`/admin/projects/${encodeURIComponent(id)}`, {
        method: "DELETE",
        csrfToken,
      });
    },

    reorder(items: ReorderItem[], csrfToken: string) {
      return write<Project[]>(
        "/admin/projects/reorder",
        "PUT",
        { items },
        csrfToken,
      );
    },
  },

  categories: {
    list() {
      return read<Category[]>("/admin/categories");
    },

    create(input: CategoryInput, csrfToken: string) {
      return write<Category>("/admin/categories", "POST", input, csrfToken);
    },

    update(id: string, input: CategoryInput, csrfToken: string) {
      return write<Category>(
        `/admin/categories/${encodeURIComponent(id)}`,
        "PUT",
        input,
        csrfToken,
      );
    },

    remove(id: string, csrfToken: string) {
      return request<void>(`/admin/categories/${encodeURIComponent(id)}`, {
        method: "DELETE",
        csrfToken,
      });
    },

    reorder(items: ReorderItem[], csrfToken: string) {
      return write<Category[]>(
        "/admin/categories/reorder",
        "PUT",
        { items },
        csrfToken,
      );
    },
  },

  media: {
    list() {
      return read<MediaAsset[]>("/admin/media");
    },

    get(id: string) {
      return read<MediaAsset>(`/admin/media/${encodeURIComponent(id)}`);
    },

    usage(id: string) {
      return read<MediaUsage>(`/admin/media/${encodeURIComponent(id)}/usage`);
    },

    upload(file: File, alt: string, csrfToken: string) {
      const form = new FormData();

      form.append("file", file);
      form.append("alt", alt);

      return write<MediaAsset>("/admin/media", "POST", form, csrfToken);
    },

    update(id: string, alt: string, csrfToken: string) {
      return write<MediaAsset>(
        `/admin/media/${encodeURIComponent(id)}`,
        "PATCH",
        { alt },
        csrfToken,
      );
    },

    replace(id: string, file: File, csrfToken: string, alt?: string) {
      const form = new FormData();

      form.append("file", file);

      if (alt !== undefined) {
        form.append("alt", alt);
      }

      return write<MediaAsset>(
        `/admin/media/${encodeURIComponent(id)}/replace`,
        "PUT",
        form,
        csrfToken,
      );
    },

    remove(id: string, csrfToken: string) {
      return request<void>(`/admin/media/${encodeURIComponent(id)}`, {
        method: "DELETE",
        csrfToken,
      });
    },
  },

  site: {
    async get(section: SiteSection) {
      const response = await request<ApiResponse<SiteDocument | null>>(`/admin/site/${section}`);
      return response.data;
    },

    async update(section: SiteSection, content: unknown, csrfToken: string) {
      const response = await request<ApiResponse<SiteDocument>>(`/admin/site/${section}`, {
        method: "PUT",
        body: JSON.stringify(content),
        csrfToken,
      });
      return response.data;
    },

    list() {
      return read<SiteSectionEntry[]>("/admin/site");
    },
  },
};
