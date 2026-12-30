import { WorkspacePage } from '@/components/layout/workspace-page';

export default function Page() {
  return (<WorkspacePage permission="credential:manage" titleKey="navCredentials" />);
}

