# 🤝 Interview Connect

스마트한 AI 모의 면접 및 P2P 실시간 면접 연습 플랫폼입니다. 사용자의 희망 직무에 맞춘 개인화된 경험과 최첨단 AI 분석 기술을 결합하여 취업 준비의 새로운 패러다임을 제시합니다.

---

## 🌟 핵심 기능

### 1. AI 모의 면접 (AI Interview)
- **Gemini AI 기반 인터랙티브 면접**: 지원자의 직무와 자기소개를 바탕으로 실시간 꼬리 질문을 던집니다.
- **아이스브레이킹 로직**: 긴장을 풀어주는 자기소개 단계부터 점진적으로 심화되는 면접 프로세스를 제공합니다.
- **상세 분석 리포트**: 답변 점수, 감정 분석, 강점/약점 및 개선 팁을 시각화된 리포트로 제공합니다.

### 2. P2P 실시간 면접 (Live P2P Mode)
- **WebRTC 기반 화상 면접**: Socket.io와 WebRTC를 결합하여 지연 없는 고화질 화상/음성 통신을 지원합니다.
- **실시간 채팅 및 알림**: '입력 중...', '입장 알림' 등 현장감 넘치는 커뮤니케이션 기능을 포함합니다.
- **직무 매칭 시스템**: 동일한 직군을 준비하는 파트너와 자동으로 매칭해줍니다.

### 3. 개인화 대시보드
- **희망 직무 맞춤형 질문**: 회원가입 시 설정한 직무에 맞춰 메인 화면의 랜덤 연습 질문이 자동으로 큐레이션됩니다.
- **면접 통계 및 히스토리**: 과거 면접 점수 추이와 상세 대화 내역을 한눈에 관리할 수 있습니다.

---

## 🛠 Tech Stack

- **Backend**: Node.js (Express), MongoDB (Mongoose)
- **Frontend**: HTML5, CSS3 (Vanilla), JavaScript (ES6+)
- **Real-time**: Socket.io, WebRTC
- **AI Model**: Google Generative AI (Gemini Flash 1.5)
- **DevOps**: Docker, PM2, Render.com (CD)

---

## 🚀 Deployment & Security (Lecture Requirements)

본 프로젝트는 강의에서 배운 최신 DevOps 실무를 충실히 반영하고 있습니다.

1.  **Dockerization**: `Dockerfile` 및 `.dockerignore`를 통해 환경 독립적인 패키징 완료.
2.  **Secret Management**: `cross-env` 및 시스템 환경 변수를 활용하여 민감 정보(`.env`) 유출 방지.
3.  **Process Management**: PM2 클러스터 모드를 적용하여 CPU 코어 활용 최적화 및 무중단 운영.
4.  **Monitoring**: 서버 리소스(CPU, Memory) 자동 모니터링 스크립트 가동.

---

## 📦 실행 방법

### 로컬 실행
```bash
npm install
npm run dev
```

### Docker 빌드
```bash
docker build -t interview-connect .
docker run -p 5000:5000 --env-file .env interview-connect
```

---

## 🔗 배포 URL
[https://interview-connect-xxxx.onrender.com](https://interview-connect-xxxx.onrender.com)
*(실제 배포 후 생성된 URL로 교체하세요)*
