import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'RIFT — League Companion', description: 'Tra cứu người chơi, trận đấu và chuyên gia từng tướng.' };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="vi"><body>{children}</body></html>; }
