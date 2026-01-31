# SEO 메타데이터 설정 완료 ✅

## 📋 개요

Next.js 15 기준으로 완벽한 SEO 최적화와 SNS 공유를 위한 메타데이터를 추가했습니다.

---

## ✅ 추가된 메타데이터

### 1. **기본 메타데이터**

```typescript
title: {
  default: "AI 할일 관리 서비스",
  template: "%s | AI 할일 관리",
}
description: "AI가 도와주는 똑똑한 할일 관리 서비스"
```

**설명**:
- `default`: 기본 타이틀
- `template`: 하위 페이지에서 자동으로 " | AI 할일 관리" 추가

**예시**:
- 메인 페이지: "AI 할일 관리 서비스"
- 로그인 페이지: "로그인 | AI 할일 관리"

---

### 2. **SEO 키워드**

```typescript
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
]
```

**효과**: 검색 엔진에서 관련 키워드로 검색 시 노출 확률 증가

---

### 3. **검색 엔진 크롤러 설정**

```typescript
robots: {
  index: true,           // 검색 엔진 인덱싱 허용
  follow: true,          // 링크 따라가기 허용
  googleBot: {
    index: true,
    follow: true,
    "max-video-preview": -1,      // 비디오 미리보기 무제한
    "max-image-preview": "large", // 이미지 미리보기 큰 사이즈
    "max-snippet": -1,            // 텍스트 미리보기 무제한
  },
}
```

**효과**: Google 검색 결과에서 풍부한 미리보기 제공

---

### 4. **Open Graph (Facebook, LinkedIn, KakaoTalk)**

```typescript
openGraph: {
  type: "website",
  locale: "ko_KR",
  url: "https://ai-todo-manager.com",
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
}
```

**효과**:
- 카카오톡, Facebook, LinkedIn 등에 링크 공유 시 예쁜 카드 형태로 표시
- 권장 이미지 크기: **1200x630px**

**미리보기 예시**:
```
┌─────────────────────────────────┐
│ [이미지: og-image.png]          │
│                                 │
│ AI 할일 관리 서비스             │
│ AI가 도와주는 똑똑한 할일 관리  │
│ ai-todo-manager.com             │
└─────────────────────────────────┘
```

---

### 5. **Twitter Card**

```typescript
twitter: {
  card: "summary_large_image",
  title: "AI 할일 관리 서비스",
  description: "AI가 도와주는 똑똑한 할일 관리 서비스",
  images: ["/og-image.png"],
  creator: "@ai_todo_manager",
}
```

**효과**: 트위터에 링크 공유 시 큰 이미지 카드로 표시

---

### 6. **모바일 앱 설정**

```typescript
appleWebApp: {
  capable: true,
  title: "AI 할일 관리",
  statusBarStyle: "default",
}
```

**효과**: iOS Safari에서 "홈 화면에 추가" 시 앱처럼 동작

---

### 7. **PWA (Progressive Web App)**

```typescript
manifest: "/manifest.json"
```

**효과**: 
- 모바일에서 앱처럼 설치 가능
- 오프라인 지원 준비
- 홈 화면 아이콘 추가

---

## 📁 생성된 파일

### 1. `app/layout.tsx`
✅ 완벽한 메타데이터 추가

### 2. `public/manifest.json`
```json
{
  "name": "AI 할일 관리 서비스",
  "short_name": "AI TODO",
  "description": "AI가 도와주는 똑똑한 할일 관리 서비스",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#000000",
  "icons": [...]
}
```

**용도**: PWA 매니페스트 (앱 설치 정보)

### 3. `app/robots.ts`
```typescript
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/auth/callback'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
```

**용도**: 
- 검색 엔진 크롤러 가이드
- `/api/` 경로는 크롤링 제외
- 자동 생성: `http://localhost:3000/robots.txt`

### 4. `app/sitemap.ts`
```typescript
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1,
    },
    // ...
  ];
}
```

**용도**: 
- 사이트맵 자동 생성
- 검색 엔진에 페이지 구조 알림
- 자동 생성: `http://localhost:3000/sitemap.xml`

---

## 🎨 필요한 이미지 (선택사항)

### 1. Open Graph 이미지
**경로**: `public/og-image.png`
**크기**: 1200x630px
**용도**: SNS 공유 시 표시

### 2. 파비콘
**경로**: `public/favicon.ico` (이미 있음)
**크기**: 32x32px
**용도**: 브라우저 탭 아이콘

### 3. Apple Touch Icon
**경로**: `public/apple-touch-icon.png`
**크기**: 180x180px
**용도**: iOS 홈 화면 아이콘

### 4. PWA 아이콘
**경로**: 
- `public/icon-192.png` (192x192px)
- `public/icon-512.png` (512x512px)
**용도**: 앱 설치 시 아이콘

---

## 🔍 테스트 방법

### 1. 개발 서버 실행
```bash
npm run dev
```

### 2. 메타데이터 확인
```
1. http://localhost:3000 접속
2. 브라우저 개발자 도구 (F12)
3. Elements 탭에서 <head> 확인
4. <meta> 태그들 확인
```

### 3. robots.txt 확인
```
http://localhost:3000/robots.txt
```

**예상 출력**:
```
User-Agent: *
Allow: /
Disallow: /api/
Disallow: /auth/callback
Disallow: /_next/

Sitemap: http://localhost:3000/sitemap.xml
Host: http://localhost:3000
```

### 4. sitemap.xml 확인
```
http://localhost:3000/sitemap.xml
```

**예상 출력**:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>http://localhost:3000</loc>
    <lastmod>2026-01-30T...</lastmod>
    <changefreq>daily</changefreq>
    <priority>1</priority>
  </url>
  ...
</urlset>
```

### 5. Open Graph 미리보기 테스트

#### Facebook Sharing Debugger
```
https://developers.facebook.com/tools/debug/
```
1. URL 입력: `https://your-domain.com`
2. "Fetch new scrape information" 클릭
3. 미리보기 확인

#### Twitter Card Validator
```
https://cards-dev.twitter.com/validator
```
1. URL 입력
2. "Preview card" 클릭
3. 미리보기 확인

#### LinkedIn Post Inspector
```
https://www.linkedin.com/post-inspector/
```
1. URL 입력
2. "Inspect" 클릭
3. 미리보기 확인

---

## 📊 SEO 체크리스트

### ✅ 완료된 항목
- [x] 제목 (Title) 설정
- [x] 설명 (Description) 설정
- [x] 키워드 (Keywords) 추가
- [x] Open Graph 메타 태그
- [x] Twitter Card 메타 태그
- [x] robots.txt 생성
- [x] sitemap.xml 생성
- [x] PWA manifest.json
- [x] 모바일 최적화 (viewport)
- [x] 언어 설정 (lang="ko")
- [x] Canonical URL
- [x] 아이콘 설정

### ⏳ 선택사항 (향후 추가)
- [ ] og-image.png 생성 (1200x630px)
- [ ] apple-touch-icon.png 생성 (180x180px)
- [ ] PWA 아이콘 생성 (192px, 512px)
- [ ] Google Search Console 등록
- [ ] Google Analytics 추가
- [ ] 구조화된 데이터 (Schema.org)

---

## 🌐 프로덕션 배포 시 추가 작업

### 1. 환경 변수 설정
```bash
# .env.production
NEXT_PUBLIC_APP_URL=https://your-actual-domain.com
```

### 2. 도메인 변경
`app/layout.tsx`의 `metadataBase`가 환경 변수를 사용하므로 자동 적용됩니다.

### 3. Google Search Console
```
1. https://search.google.com/search-console 접속
2. 속성 추가: your-domain.com
3. 소유권 확인
4. sitemap.xml 제출
```

### 4. 소셜 미디어 메타 태그 테스트
배포 후 위의 "Open Graph 미리보기 테스트" 섹션의 도구들로 재확인

---

## 🎯 기대 효과

### 1. 검색 엔진 최적화 (SEO)
```
✅ Google 검색 결과 개선
✅ 검색 순위 상승 가능성
✅ 풍부한 검색 결과 (Rich Snippets)
```

### 2. SNS 공유 최적화
```
✅ 카카오톡, Facebook 공유 시 예쁜 카드
✅ 클릭률 (CTR) 증가
✅ 브랜드 인지도 향상
```

### 3. 모바일 사용자 경험
```
✅ 홈 화면에 앱 추가 가능
✅ 앱처럼 동작
✅ 오프라인 지원 준비
```

---

## 📝 페이지별 메타데이터 커스터마이징 (향후)

특정 페이지에서 메타데이터를 오버라이드하려면:

```typescript
// app/login/page.tsx
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '로그인',
  description: 'AI 할일 관리 서비스에 로그인하세요',
  openGraph: {
    title: '로그인 | AI 할일 관리',
    description: 'AI 할일 관리 서비스에 로그인하세요',
  },
};

export default function LoginPage() {
  // ...
}
```

**결과**: "로그인 | AI 할일 관리" (template 자동 적용)

---

## 🔧 문제 해결

### Q1: og-image.png가 없어서 SNS 공유 시 이미지가 안 보여요
**A**: 
1. Canva나 Figma에서 1200x630px 이미지 생성
2. `public/og-image.png`로 저장
3. 서버 재시작

### Q2: robots.txt 접속 시 404 오류
**A**: 
- `app/robots.ts` 파일 확인
- 서버 재시작 (`Ctrl+C` → `npm run dev`)

### Q3: sitemap.xml 접속 시 404 오류
**A**: 
- `app/sitemap.ts` 파일 확인
- 서버 재시작

### Q4: 메타 태그가 HTML에 안 보여요
**A**: 
- Next.js 15에서는 자동으로 `<head>`에 추가됨
- 브라우저 개발자 도구에서 확인
- View Page Source (우클릭 → 페이지 소스 보기)로 확인

---

## 🎉 완료!

**SEO 메타데이터 설정이 완벽하게 완료되었습니다!**

- ✅ Next.js 15 Metadata 타입 사용
- ✅ SEO 최적화
- ✅ SNS 공유 최적화 (Open Graph, Twitter Card)
- ✅ PWA 준비 (manifest.json)
- ✅ 검색 엔진 가이드 (robots.txt, sitemap.xml)
- ✅ 모바일 최적화

**서버를 재시작하고 `http://localhost:3000/robots.txt`와 `http://localhost:3000/sitemap.xml`을 확인해보세요!** 🚀

더 자세한 내용은 `SEO_METADATA_SETUP.md`를 참고하세요.
