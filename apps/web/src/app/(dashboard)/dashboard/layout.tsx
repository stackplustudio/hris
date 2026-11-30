import type { Metadata } from 'next';
import WorkspaceLayout from '@/components/workspace-layout';
export const metadata: Metadata = { title: 'Ruang kerja perusahaan | StackPlus HRIS' };
export default function Layout({ children }: { children: React.ReactNode }) { return <WorkspaceLayout>{children}</WorkspaceLayout>; }
