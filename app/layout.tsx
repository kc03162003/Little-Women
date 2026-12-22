import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: '耶誕節｜馬區家的閱讀任務', description: '六年級國語第十課〈耶誕節〉閱讀理解遊戲。' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="zh-Hant"><body>{children}</body></html>; }
