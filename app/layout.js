import { IBM_Plex_Sans, Source_Serif_4 } from 'next/font/google';
import './globals.css';

const sans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--font-sans' });
const serif = Source_Serif_4({ subsets: ['latin'], weight: ['500', '600'], display: 'swap', variable: '--font-serif' });

export const metadata = {
  title: 'TailorAI · Truthful resume tailoring',
  description: 'Tailor your real experience to any job, with every line checked against your resume, and track your applications.'
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
