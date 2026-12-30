import type { ProjectRequest } from '@/types/auth';

export type ProjectFormState = ProjectRequest;

export interface ProjectFormErrors {
  title?: string;
  storyDescription?: string;
  durationSeconds?: string;
  aspectRatio?: string;
  assetIds?: string;
}
