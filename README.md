# Falcon Listening Tauri

영어 듣기 학습(대화 재생)에 집중하는 Tauri 2 + Vite + React 데스크톱 앱입니다.

관리자가 등록한 대화·문장 대본(화자: 대사 형식)을 턴 단위로 나누고, 백엔드 TTS(`/api/ai/speech`)로
화자별 음성을 재생하며 스크립트와 해석을 함께 보여줍니다.

## 개발 실행

```bash
npm install
npm run dev
```

Tauri 앱 실행:

```bash
npm run tauri dev
```

## 현재 메뉴

- 듣기 자료
- 설정
