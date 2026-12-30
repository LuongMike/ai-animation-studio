import { create } from 'zustand';

interface FoundationState {
  phase: string;
}

export const useFoundationStore = create<FoundationState>(() => ({
  phase: '0',
}));
