import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // 기본 메타데이터
  title: {
    default: "AI 할일 관리 서비스",
    template: "%s | AI 할일 관리",
  },
  description: "AI가 도와주는 똑똑한 할일 관리 서비스",
  
  // 키워드 (SEO)
  keywords: [
    "AI 할일 관리",
    "할일 관리",
    "투두리스트",
    "TODO",
    "생산성",
    "작업 관리",
    "Gemini AI",
    "스마트 일정",
    "자동 분석",
  ],
  
  // 저작자 및 크리에이터
  authors: [{ name: "AI Todo Manager" }],
  creator: "AI Todo Manager",
  publisher: "AI Todo Manager",
  
  // 앱 관련 정보
  applicationName: "AI 할일 관리 서비스",
  category: "productivity",
  
  // 검색 엔진 설정
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  
  // Open Graph (Facebook, LinkedIn 등)
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: process.env.NEXT_PUBLIC_APP_URL || "https://ai-todo-manager.com",
    siteName: "AI 할일 관리 서비스",
    title: "AI 할일 관리 서비스",
    description: "AI가 도와주는 똑똑한 할일 관리 서비스",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "AI 할일 관리 서비스",
      },
    ],
  },
  
  // Twitter Card
  twitter: {
    card: "summary_large_image",
    title: "AI 할일 관리 서비스",
    description: "AI가 도와주는 똑똑한 할일 관리 서비스",
    images: ["/og-image.png"],
    creator: "@ai_todo_manager",
  },
  
  // 모바일 앱 관련
  appleWebApp: {
    capable: true,
    title: "AI 할일 관리",
    statusBarStyle: "default",
  },
  
  // 기타 메타데이터
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  
  // 메타데이터 베이스 (다국어 지원 준비)
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  
  // 대체 언어 (향후 확장용)
  alternates: {
    canonical: "/",
    languages: {
      "ko-KR": "/",
    },
  },
  
  // 아이콘 설정
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  
  // 매니페스트
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
