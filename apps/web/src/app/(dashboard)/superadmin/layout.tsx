import type { Metadata } from 'next';
import WorkspaceLayout from '@/components/workspace-layout';
export const metadata: Metadata = { title: 'Administrasi platform | StackPlus HRIS' };
export default function Layout({ children }: { children: React.ReactNode }) { return <WorkspaceLayout>{children}</WorkspaceLayout>; }
