# 프로젝트 결과 보고서: Interview Connect

## 1. 프로젝트 개요
**Interview Connect**는 AI 기반의 모의 면접과 사용자 간 P2P 실시간 면접 연습을 결합한 통합 인터뷰 준비 플랫폼입니다. 구직자들이 실전과 유사한 환경에서 면접을 연습하고, AI의 객관적인 피드백을 통해 역량을 강화할 수 있도록 설계되었습니다.

## 2. 주요 기능
### 2.1 AI 모의 면접 (AI Interview)
- **Google Gemini API**를 활용한 지능형 인터랙티브 면접.
- 직무 맞춤형 질문 및 꼬리 질문 생성.
- 면접 종료 후 답변 점수, 감정 분석, 강점/약점이 포함된 상세 리포트 제공.

### 2.2 P2P 실시간 면접 (Live P2P Mode)
- **WebRTC** 및 **Socket.io**를 이용한 고품질 화상/음성 통신.
- 실시간 채팅 및 입장/상태 알림 기능.
- 공통 관심 직무를 가진 파트너와의 자동 매칭 시스템.

### 2.3 개인화 서비스
- 회원가입 시 설정한 희망 직무 기반 질문 큐레이션.
- 면접 히스토리 및 통계 관리 대시보드.

## 3. 기술 스택 (Tech Stack)
- **Backend**: Node.js (Express), MongoDB (Mongoose)
- **Frontend**: Vanilla JavaScript (ES6+), HTML5, CSS3
- **Real-time**: Socket.io, WebRTC
- **AI**: Google Generative AI (Gemini Flash 1.5)
- **DevOps**: Docker, PM2, Render.com

## 4. 시스템 아키텍처
- **MVC 패턴**: `controllers`, `models`, `routes`로 계층화된 서버 구조.
- **실시간 계층**: `socketHandler`를 통한 이벤트 기반 통신.
- **데이터 관리**: MongoDB Atlas를 통한 클라우드 DB 연동.

## 5. 배포 및 운영 전략
### 5.1 Dockerization
- 환경 독립성을 위해 `Dockerfile`을 작성하고 멀티 스테이지 빌드 지향.
- `node:18-alpine` 경량 이미지를 사용하여 효율적인 리소스 관리.

### 5.2 Render.com 배포
- GitHub 저장소 연동을 통한 CI/CD 파이프라인 구축.
- 환경 변수(`MONGODB_URI`, `GEMINI_API_KEY`)의 안전한 관리.

## 6. 결론
본 프로젝트는 현대적인 웹 기술과 최신 AI 모델을 결합하여 실질적인 사회적 가치(구직 효율화)를 창출하는 데 중점을 두었습니다. 향후 음성 인식(STT) 강화 및 더 정교한 분석 모델 도입을 통해 완성도를 높일 계획입니다.
