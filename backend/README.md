# FastAPI 백엔드 실행

```bash
cd backend
python -m venv .venv
. .venv/Scripts/Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# .env 설정:
# - OPENAI_API_KEY
# - (선택) APP_API_KEY
# - (선택) RATE_LIMIT_PER_MINUTE
# - (선택) ALLOWED_ORIGINS
uvicorn main:app --reload --host 0.0.0.0 --port 8000 --no-access-log
```

프론트(`health-nutrition-mvp.html`)에서 상단 `서버 주소 설정`을 눌러 서버 주소를 맞추면 됩니다.

## 주요 엔드포인트

- `GET /health` : 서버 상태 확인
- `POST /api/health/extract` : 건강검진 결과지(이미지/PDF 텍스트) 수치 추출
- `POST /api/meal/analyze` : 나이/성별 + 검진 수치 + 음식(사진 또는 텍스트) 기반 맞춤 식단 분석

## 개인정보/보안 동작

- 업로드 원본 파일의 해시를 계산/저장하지 않습니다.
- 업로드 base64/바이트/중간 텍스트는 요청 처리 직후 서버 메모리 참조를 즉시 해제합니다.
- 권장 실행 옵션은 `--no-access-log`이며, 요청 로그 최소화를 위한 설정입니다.
- `/api/*` 엔드포인트에 기본 Rate Limit(분당 요청 수 제한)이 적용됩니다.
- `APP_API_KEY`를 설정하면 `X-App-Key` 헤더 인증이 활성화됩니다.
- CORS는 `ALLOWED_ORIGINS` 값으로 제한됩니다(기본값: `https://shimn8n.pe.kr` 등).

## 주의

- 본 서비스 응답은 참고용 식단 가이드이며 의료 진단/처방이 아닙니다.
- 스캔형 PDF는 텍스트 추출이 어려울 수 있어 이미지 업로드(JPG/PNG)를 권장합니다.