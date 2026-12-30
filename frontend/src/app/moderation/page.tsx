import { WorkspacePage } from '@/components/layout/workspace-page';

export default function Page() {
  return (<WorkspacePage permission="moderation:read" titleKey="navModeration" />);
}

