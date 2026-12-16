# 📸 InstaGrid

인스타그램 피드를 위한 그리드 이미지 분할 도구

[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen)](https://insta-grid.pages.dev)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Built with Amazon Q](https://img.shields.io/badge/Built%20with-Amazon%20Q-FF9900?logo=amazon-aws)](https://aws.amazon.com/q/)

## ✨ 주요 기능

- 🎨 **직관적인 편집**: 드래그로 이미지 이동, 마우스 휠로 확대/축소
- 📱 **모바일 지원**: 터치 제스처로 편집 가능
- 🎯 **정확한 비율**: 인스타그램 피드에 완벽하게 맞는 3:4 비율
- 📐 **다양한 그리드**: 1줄(3개), 2줄(6개), 3줄(9개) 선택 가능
- 🌈 **배경 자동 채우기**: 블러 처리된 배경으로 자연스러운 확장
- 💾 **간편한 다운로드**: 개별 또는 전체 다운로드 지원
- 🚀 **빠른 처리**: 클라이언트 사이드 처리로 즉시 생성

## 🎯 사용 방법

1. **이미지 업로드**
   - "이미지 선택하기" 버튼 클릭
   - 원하는 이미지 선택

2. **그리드 설정**
   - 캔버스 옆 [+] 버튼으로 줄 추가 (최대 3줄)
   - [-] 버튼으로 줄 제거 (최소 1줄)
   - 1줄: 3개 이미지 / 2줄: 6개 이미지 / 3줄: 9개 이미지

3. **이미지 편집**
   - 드래그로 위치 조정
   - 마우스 휠로 확대/축소
   - 모바일: 터치로 조작

4. **이미지 생성**
   - "이미지 생성하기" 버튼 클릭
   - 선택한 줄 수만큼 이미지 자동 생성

5. **다운로드 & 업로드**
   - 개별 또는 전체 다운로드
   - 인스타그램에 **역순**으로 업로드 (오른쪽 아래부터 왼쪽 위로)

## 🛠️ 기술 스택

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Canvas API**: 이미지 처리 및 편집
- **Design**: Glassmorphism, Dark Mode
- **Development**: Amazon Q Developer (Vibe Coding), Claude Code (화질 개선)

## 🔧 Claude Code로 개선한 점

### 결과 이미지 화질 개선
- **원본 해상도에서 직접 분할**: 기존에는 300x400 미리보기 캔버스에서 조각을 잘라 1080폭으로 약 3.6배 확대해 흐려졌습니다. 이제 원본 이미지에서 같은 영역을 직접 잘라내므로 고화질 사진은 확대 없이 선명하게 출력됩니다.
- **미리보기와 결과 영역 일치**: 미리보기와 결과가 같은 배치 계산(`getDrawRect()`)을 공유해 편집 화면에서 보이는 영역 그대로 잘립니다.
- **위아래 잘림 해결**: 3:4 조각을 폭 1080에 맞추느라 높이가 1440이 되어 위아래 45px씩 잘리던 문제를 수정했습니다. 이제 조각을 높이 1350에 맞춰 1080x1350(4:5) 가운데에 배치합니다.
  - 인스타 프로필 그리드는 4:5 게시물의 가운데 3:4 영역을 보여주므로 그리드에서 조각이 정확히 이어지고, 게시물을 열면 좌우 약 34px의 블러 배경이 보입니다.
- **블러 배경 개선**: 블러 배경도 원본 해상도로 그리며, 가장자리가 어둡게 번지지 않도록 캔버스보다 넓게 그립니다.
- **서비스 워커 캐시 갱신**: `CACHE_NAME`을 `instagrid-v2`로 올려 기존 사용자에게도 수정본이 반영됩니다.

### 검증 결과 (가로/세로 사진 × 1~3줄, 수정 전 → 후)
| 항목 | 수정 전 | 수정 후 |
|---|---|---|
| 미리보기 대비 결과 영역 오차 | 20.6 ~ 40.5 | 3.3 ~ 8.0 |
| 조각 경계 오차 | 21.4 ~ 51.3 | 2.3 ~ 7.1 |
| 선명도 (원본 직접 렌더링 대비) | 0.27 ~ 0.85 | 0.85 ~ 0.99 |

> 오차는 픽셀 채널 평균 절대오차(0~255), 선명도는 고주파 성분 비율입니다. 원본이 작아 조각 높이가 1350px 미만이면 확대는 불가피합니다.

## 📦 설치 및 실행

```bash
# 저장소 클론
git clone https://github.com/haileysunn/insta-grid.git

# 디렉토리 이동
cd insta-grid

# 로컬 서버 실행 (예: Live Server)
# 또는 index.html 파일을 브라우저에서 직접 열기
```

## 🌐 배포

Cloudflare Pages로 배포됩니다.

**Live Demo**: [https://insta-grid.pages.dev](https://insta-grid.pages.dev)

## 📱 지원 브라우저

- ✅ Chrome (권장)
- ✅ Firefox
- ✅ Safari
- ✅ Edge
- ✅ 모바일 브라우저

## 📲 앱으로 설치하기 (PWA)

InstaGrid는 Progressive Web App으로 홈 화면에 설치하여 앱처럼 사용할 수 있습니다!

### Android (Chrome)
1. 사이트 접속
2. 주소창 옆 **"설치"** 버튼 클릭
3. "설치" 확인
4. 홈 화면에 아이콘 추가됨 ✨

### iOS (Safari)
1. 사이트 접속
2. 하단 **공유** 버튼 (⬆️) 탭
3. **"홈 화면에 추가"** 선택
4. "추가" 탭
5. 홈 화면에 아이콘 추가됨 ✨

### Desktop (Chrome/Edge)
1. 사이트 접속
2. 주소창 오른쪽 **설치** 아이콘 클릭
3. "설치" 확인
4. 독립 앱으로 실행됨 ✨

### PWA 장점
- 💡 오프라인에서도 사용 가능
- ⚡ 빠른 로딩 속도
- 📱 앱처럼 실행 (전체 화면)
- 🔄 자동 업데이트
- 💾 용량 절약 (네이티브 앱보다 가벼움)

## 📝 라이선스

MIT License - 자유롭게 사용하세요!

## 👤 개발자

**haileysunn**

- GitHub: [@haileysunn](https://github.com/haileysunn)
- Email: haileysunn.o3o@gmail.com

## 🎨 크레딧

- **로고 & 파비콘 디자인**: DDN (Gemini AI 활용)

## 🙏 감사의 말

이 프로젝트는 [Amazon Q Developer](https://aws.amazon.com/q/)의 Vibe Coding 기능을 활용하여 개발되었고, [Claude Code](https://claude.com/claude-code)로 결과 이미지 화질을 개선했습니다.

이 프로젝트를 사용해주셔서 감사합니다!

---

⭐ 이 프로젝트가 도움이 되었다면 Star를 눌러주세요!
