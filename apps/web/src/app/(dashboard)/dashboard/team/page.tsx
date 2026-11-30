import type { Metadata } from 'next';
import { WorkspaceHome } from '@/components/workspace-home';
export const metadata: Metadata = { title: 'Ruang tim | StackPlus HRIS' };
export default function Page() { return <WorkspaceHome kind="team" />; }
