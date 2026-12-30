export interface UserSummary {
  id: string;
  email: string;
  displayName: string;
  status: string;
  locale: string;
  createdAt: string;
  phone: string | null;
  jobTitle: string | null;
  organization: string | null;
  bio: string | null;
  accountType: string;
  studioName: string | null;
  taxCode: string | null;
  websiteUrl: string | null;
  portfolioUrl: string | null;
  serviceCategories: string | null;
  providerAgreement: boolean;
  roles: string[];
  permissions: string[];
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserSummary;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
  phone?: string | null;
  jobTitle: string;
  organization?: string | null;
  bio?: string | null;
  locale: string;
  accountType: 'USER' | 'PROVIDER';
  studioName?: string | null;
  taxCode?: string | null;
  websiteUrl?: string | null;
  portfolioUrl?: string | null;
  serviceCategories?: string | null;
  providerAgreement?: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  displayName: string;
  locale?: string;
  phone?: string | null;
  jobTitle?: string | null;
  organization?: string | null;
  bio?: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateRolesRequest {
  roles: string[];
}

export interface UpdateRolePermissionsRequest {
  permissions: string[];
}

export interface RolePermissionMatrix {
  roles: string[];
  permissions: { code: string; displayName: string; description: string }[];
  assignments: { role: string; permission: string }[];
}

export interface PermissionRequest {
  code?: string;
  displayName: string;
  description?: string;
}

export interface UserPermissionsResponse {
  userId: string;
  email: string;
  displayName: string;
  roles: string[];
  permissions: string[];
}

export interface AuditLogEntry {

  id: string;
  occurredAt: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  outcome: string;
  detail: string | null;
}

export interface AuditLogQuery {
  page?: number;
  size?: number;
  keyword?: string;
  action?: string;
  outcome?: string;
  sort?: string;
}

export interface ApiProblem {
  type?: string;
  title?: string;
  status?: number;
  code?: string;
  message?: string;
}

export interface UserListQuery {
  page?: number;
  size?: number;
  keyword?: string;
  status?: string;
  role?: string;
  sort?: string;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface CredentialProfile {
  id: string;
  name: string;
  capability: string;
  maskedSecret: string;
  gcpProjectId: string | null;
  gcpRegion: string | null;
  status: string;
  lastValidatedAt: string | null;
  createdAt: string;
}

export interface CapabilityProfile {
  code: string;
  label: string;
  description: string;
  configured: boolean;
}

export interface CredentialRequest {
  name: string;
  capability: string;
  secret: string;
  gcpProjectId?: string;
  gcpRegion?: string;
}

export interface CredentialValidation {
  id: string;
  capability: string;
  status: string;
  message: string;
}

export interface CredentialModel {
  id: string;
  displayName: string;
  capability: string;
}
export interface AssetProfile {
  id: string;
  name: string;
  assetType: string;
  category: string;
  contentType: string;
  sizeBytes: number;
  previewUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetCategory {
  code: string;
  label: string;
}

export interface AssetQuery {
  page?: number;
  size?: number;
  keyword?: string;
  category?: string;
}

export interface AssetUpdateRequest {
  name: string;
  category: string;
}

export interface AspectRatioOption {
  code: string;
  label: string;
}

export interface ProjectAssetRef {
  id: string;
  name: string;
  assetType: string;
  previewUrl: string;
}

export interface ProjectProfile {
  id: string;
  title: string;
  storyDescription: string;
  durationSeconds: number;
  aspectRatio: string;
  status: string;
  assets: ProjectAssetRef[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRequest {
  title: string;
  storyDescription: string;
  durationSeconds: number;
  aspectRatio: string;
  assetIds: string[];
}
