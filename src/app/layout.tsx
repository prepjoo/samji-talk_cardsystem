import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '삼지토크 카드 테이블',
  description: '삼지작법 카드를 온라인 탁자에서 섞고, 뒤집고, 놓으며 따져 묻고, 생각을 세우고, 세 마디로 말하는 연습.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0F1D36' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <footer className="foot">강호주 · 삼지작법, 옛 불교 논리학에서 온 세 마디 말하기 · 점수와 순위를 매기지 않습니다 · 기록은 이 기기에만 남습니다</footer>
      </body>
    </html>
  );
}
