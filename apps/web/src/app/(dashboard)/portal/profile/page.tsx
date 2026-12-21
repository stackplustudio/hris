import type { Metadata } from 'next';
import { WorkspaceHome } from '@/components/workspace-home';

export const metadata: Metadata = { title: 'Profil saya | StackPlus HRIS' };

export default function Page() {
  return <WorkspaceHome kind="profile" />;
}
