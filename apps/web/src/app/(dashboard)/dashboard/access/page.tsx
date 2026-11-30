import type { Metadata } from 'next';
import { AccountRecovery } from '@/components/auth/account-recovery';
export const metadata: Metadata = { title: 'Pemulihan akun perusahaan | StackPlus HRIS' };
export default function Page() { return <AccountRecovery />; }
