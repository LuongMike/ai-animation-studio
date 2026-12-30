import { clientConfig } from '@/config/env';
import { useAuthStore } from '@/stores/auth-store';
import { ApiError, type SystemHealthResponse } from '@/types/api';
import type {
  ApiProblem,
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  PagedResponse,
  RegisterRequest,
  UpdateProfileRequest,
  UpdateRolesRequest,
  UserListQuery,
  UserSummary,
  AuditLogEntry,
  AuditLogQuery,
  PermissionRequest,
  RolePermissionMatrix,
  UserPermissionsResponse,
  UpdateRolePermissionsRequest,
  CredentialProfile,
  CapabilityProfile,
  CredentialRequest,
  CredentialValidation,
  CredentialModel,
  AssetProfile,
  AssetCategory,
  AssetQuery,
  AssetUpdateRequest,
  AspectRatioOption,
  ProjectProfile,
  ProjectRequest,
} from '@/types/auth';

const SYSTEM_HEALTH_PATH = '/api/v1/system/health';
const AUTH_PATH = '/api/v1/auth';
const USERS_PATH = '/api/v1/users';
const ADMIN_USERS_PATH = '/api/v1/admin/users';
const ADMIN_PERMISSIONS_PATH = '/api/v1/admin/permissions';
const ADMIN_LOGS_PATH = '/api/v1/admin/logs';
const CREDENTIALS_PATH = '/api/v1/credentials';
const ASSETS_PATH = '/api/v1/assets';
const PROJECTS_PATH = '/api/v1/projects';

function apiUrl(path: string): string {
  const base = clientConfig.apiBaseUrl.replace(/\/$/, '');
  return `${base}${path}`;
}

let refreshInFlight: Promise<string | null> | null = null;

async function parseProblem(response: Response): Promise<{ code?: string; message?: string }> {
  try {
    const body = (await response.json()) as ApiProblem;
    const code = body.code;
    const message = body.message ?? body.title ?? body.code ?? '';
    return { code, message };
  } catch {
    return {};
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }
  refreshInFlight = (async () => {
    try {
      const response = await fetch(apiUrl(`${AUTH_PATH}/refresh`), {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!response.ok) {
        useAuthStore.getState().clear();
        return null;
      }
      const session = (await response.json()) as AuthResponse;
      useAuthStore.getState().setSession(session);
      return session.accessToken;
    } catch {
      useAuthStore.getState().clear();
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function request<T>(
  path: string,
  init?: RequestInit,
  retryOnUnauthorized = true,
): Promise<T> {
  const token = useAuthStore.getState().accessToken;
  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  // Never force application/json on FormData (browser must set the multipart boundary)
  // or on bodyless requests such as /auth/refresh.
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Login is a credential exchange: never send a stale token from a previous session.
  if (path === `${AUTH_PATH}/login`) {
    headers.delete('Authorization');
  }

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'NETWORK_ERROR', true);
  }

  if (response.status === 401 && retryOnUnauthorized && !path.startsWith(AUTH_PATH)) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return request<T>(path, init, false);
    }
  }

  if (!response.ok) {
    const problem = await parseProblem(response);
    throw new ApiError(response.status, problem.message ?? '', problem.code);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export type DevResetTokenResponse = { email: string; resetToken: string; expiresInSeconds: number };

function jsonBody(body: unknown): RequestInit {
  return { body: JSON.stringify(body) };
}

export const apiClient = {
  getSystemHealth: () => request<SystemHealthResponse>(SYSTEM_HEALTH_PATH),

  register: (body: RegisterRequest) =>
    request<{ id: string; email: string; displayName: string; roles: string[] }>(
      `${AUTH_PATH}/register`,
      { method: 'POST', ...jsonBody(body) },
    ),
  login: (body: LoginRequest) =>
    request<AuthResponse>(`${AUTH_PATH}/login`, { method: 'POST', ...jsonBody(body) }),
  logout: () => request<void>(`${AUTH_PATH}/logout`, { method: 'POST' }),
  forgotPassword: (email: string) =>
    request<DevResetTokenResponse | void>(`${AUTH_PATH}/forgot-password`, {
      method: 'POST',
      ...jsonBody({ email }),
    }),
  resetPassword: (token: string, newPassword: string) =>
    request<void>(`${AUTH_PATH}/reset-password`, {
      method: 'POST',
      ...jsonBody({ token, newPassword }),
    }),

  getProfile: () => request<UserSummary>(`${USERS_PATH}/me`),
  updateProfile: (body: UpdateProfileRequest) =>
    request<UserSummary>(`${USERS_PATH}/me`, { method: 'PUT', ...jsonBody(body) }),
  changePassword: (body: ChangePasswordRequest) =>
    request<void>(`${USERS_PATH}/me/password`, { method: 'PUT', ...jsonBody(body) }),

  listUsers: (query: UserListQuery = {}) => {
    const params = new URLSearchParams();
    params.set('page', String(query.page ?? 0));
    params.set('size', String(query.size ?? 10));
    if (query.keyword) params.set('keyword', query.keyword);
    if (query.status) params.set('status', query.status);
    if (query.role) params.set('role', query.role);
    if (query.sort) params.set('sort', query.sort);
    return request<PagedResponse<UserSummary>>(`${ADMIN_USERS_PATH}?${params.toString()}`);
  },
  updateUserRoles: (id: string, body: UpdateRolesRequest) =>
    request<UserSummary>(`${ADMIN_USERS_PATH}/${id}/roles`, {
      method: 'PUT',
      ...jsonBody(body),
    }),
  suspendUser: (id: string) =>
    request<void>(`${ADMIN_USERS_PATH}/${id}/suspend`, { method: 'POST' }),
  reactivateUser: (id: string) =>
    request<void>(`${ADMIN_USERS_PATH}/${id}/reactivate`, { method: 'POST' }),

  getPermissionMatrix: () => request<RolePermissionMatrix>(ADMIN_PERMISSIONS_PATH),
  createPermission: (body: PermissionRequest) =>
    request<RolePermissionMatrix>(ADMIN_PERMISSIONS_PATH, {
      method: 'POST',
      ...jsonBody(body),
    }),
  updatePermission: (code: string, body: PermissionRequest) =>
    request<RolePermissionMatrix>(`${ADMIN_PERMISSIONS_PATH}/definition/${encodeURIComponent(code)}`, {
      method: 'PUT',
      ...jsonBody(body),
    }),
  deletePermission: (code: string) =>
    request<RolePermissionMatrix>(`${ADMIN_PERMISSIONS_PATH}/definition/${encodeURIComponent(code)}`, {
      method: 'DELETE',
    }),
  getUserPermissions: (id: string) =>
    request<UserPermissionsResponse>(`${ADMIN_USERS_PATH}/${id}/permissions`),
  updateUserPermissions: (id: string, body: UpdateRolePermissionsRequest) =>
    request<UserPermissionsResponse>(`${ADMIN_USERS_PATH}/${id}/permissions`, {
      method: 'PUT',
      ...jsonBody(body),
    }),
  updateRolePermissions: (role: string, body: UpdateRolePermissionsRequest) =>
    request<RolePermissionMatrix>(`${ADMIN_PERMISSIONS_PATH}/${role}`, {
      method: 'PUT',
      ...jsonBody(body),
    }),

  listCredentials: () => request<CredentialProfile[]>(CREDENTIALS_PATH),
  listCapabilities: () => request<CapabilityProfile[]>(`${CREDENTIALS_PATH}/capabilities`),
  createCredential: (body: CredentialRequest) =>
    request<CredentialProfile>(CREDENTIALS_PATH, { method: 'POST', ...jsonBody(body) }),
  updateCredential: (id: string, body: CredentialRequest) =>
    request<CredentialProfile>(`${CREDENTIALS_PATH}/${id}`, { method: 'PUT', ...jsonBody(body) }),
  validateCredential: (id: string) =>
    request<CredentialValidation>(`${CREDENTIALS_PATH}/${id}/validate`, { method: 'POST' }),
  listCredentialModels: (id: string) =>
    request<CredentialModel[]>(`${CREDENTIALS_PATH}/${id}/models`),
  deleteCredential: (id: string) =>
    request<void>(`${CREDENTIALS_PATH}/${id}`, { method: 'DELETE' }),

  listAssets: (query: AssetQuery = {}) => {
    const params = new URLSearchParams();
    params.set('page', String(query.page ?? 0));
    params.set('size', String(query.size ?? 10));
    if (query.keyword) params.set('keyword', query.keyword);
    if (query.category) params.set('category', query.category);
    return request<PagedResponse<AssetProfile>>(`${ASSETS_PATH}?${params.toString()}`);
  },
  listAssetCategories: () => request<AssetCategory[]>(`${ASSETS_PATH}/categories`),
  uploadAsset: (body: { name: string; category: string; file: File }) => {
    const data = new FormData();
    data.append('name', body.name);
    data.append('category', body.category);
    data.append('file', body.file);
    return request<AssetProfile>(ASSETS_PATH, { method: 'POST', body: data });
  },
  updateAsset: (id: string, body: AssetUpdateRequest) =>
    request<AssetProfile>(`${ASSETS_PATH}/${id}`, { method: 'PUT', ...jsonBody(body) }),
  deleteAsset: (id: string) =>
    request<void>(`${ASSETS_PATH}/${id}`, { method: 'DELETE' }),
  /** Fetches protected media as a Blob so <img>/<audio> can display it with Bearer auth. */
  fetchAssetContent: (previewUrl: string): Promise<Blob> => {
    const token = useAuthStore.getState().accessToken;
    const headers = new Headers({ Accept: 'image/*,audio/*,*/*' });
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return fetch(apiUrl(previewUrl), {
      headers,
      credentials: 'include',
      cache: 'no-store',
    }).then(async (response) => {
      if (response.status === 401) {
        const newToken = await refreshAccessToken();
        if (newToken) {
          headers.set('Authorization', `Bearer ${newToken}`);
          const retry = await fetch(apiUrl(previewUrl), {
            headers,
            credentials: 'include',
            cache: 'no-store',
          });
          if (retry.ok) return retry.blob();
          throw new ApiError(retry.status, 'ASSET_CONTENT_UNAVAILABLE');
        }
      }
      if (!response.ok) {
        throw new ApiError(response.status, 'ASSET_CONTENT_UNAVAILABLE');
      }
      return response.blob();
    });
  },

  listProjects: (query: { page?: number; size?: number; keyword?: string } = {}) => {
    const params = new URLSearchParams();
    params.set('page', String(query.page ?? 0));
    params.set('size', String(query.size ?? 10));
    if (query.keyword) params.set('keyword', query.keyword);
    return request<PagedResponse<ProjectProfile>>(`${PROJECTS_PATH}?${params.toString()}`);
  },
  listProjectAspectRatios: () => request<AspectRatioOption[]>(`${PROJECTS_PATH}/aspect-ratios`),
  getProject: (id: string) => request<ProjectProfile>(`${PROJECTS_PATH}/${id}`),
  createProject: (body: ProjectRequest) =>
    request<ProjectProfile>(PROJECTS_PATH, { method: 'POST', ...jsonBody(body) }),
  updateProject: (id: string, body: ProjectRequest) =>
    request<ProjectProfile>(`${PROJECTS_PATH}/${id}`, { method: 'PUT', ...jsonBody(body) }),
  deleteProject: (id: string) =>
    request<void>(`${PROJECTS_PATH}/${id}`, { method: 'DELETE' }),

  listAuditLogs: (query: AuditLogQuery = {}) => {
    const params = new URLSearchParams();
    params.set('page', String(query.page ?? 0));
    params.set('size', String(query.size ?? 10));
    if (query.keyword) params.set('keyword', query.keyword);
    if (query.action) params.set('action', query.action);
    if (query.outcome) params.set('outcome', query.outcome);
    if (query.sort) params.set('sort', query.sort);
    return request<PagedResponse<AuditLogEntry>>(`${ADMIN_LOGS_PATH}?${params.toString()}`);
  },
};
