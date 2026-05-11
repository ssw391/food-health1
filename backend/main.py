import base64
import asyncio
import json
import logging
import os
import re
import time
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from collections import defaultdict, deque
from io import BytesIO
from typing import Any, Deque, Dict, List, Literal, Optional
from zoneinfo import ZoneInfo

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, EmailStr, conint
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db import get_db, init_db
from models import User, AnalysisHistory
from auth import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    get_current_user,
    get_optional_user,
)

try:
    import redis.asyncio as redis_asyncio
except Exception:
    redis_asyncio = None

try:
    from dotenv import load_dotenv
    load_dotenv()
except Exception:
    pass

try:
    from pypdf import PdfReader
except Exception:
    PdfReader = None


logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("diet_api")

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions"
OPENAI_MODEL_DEFAULT = os.getenv("OPENAI_MODEL", "").strip()
OPENAI_MODEL_TEXT = (
    os.getenv("OPENAI_MODEL_TEXT", OPENAI_MODEL_DEFAULT or "gpt-4o-mini").strip()
    or "gpt-4o-mini"
)
OPENAI_MODEL_VISION = (
    os.getenv("OPENAI_MODEL_VISION", OPENAI_MODEL_DEFAULT or "gpt-4o").strip()
    or "gpt-4o"
)

APP_API_KEY = os.getenv("APP_API_KEY", "").strip()
RATE_LIMIT_PER_MINUTE = int(os.getenv("RATE_LIMIT_PER_MINUTE", "30"))

# ── 토스 로그인 설정 ──────────────────────────────────────────
TOSS_BASE_URL = "https://apps-in-toss-api.toss.im"
TOSS_CERT_PATH = os.getenv("TOSS_CERT_PATH", "").strip()   # mTLS 인증서 경로 (.pem)
TOSS_KEY_PATH  = os.getenv("TOSS_KEY_PATH",  "").strip()   # mTLS 키 경로 (.pem)
RATE_LIMIT_WINDOW_SECONDS = 60
REDIS_URL = os.getenv("REDIS_URL", "").strip()
REDIS_RATE_LIMIT_PREFIX = os.getenv("REDIS_RATE_LIMIT_PREFIX", "diet_api:rate")
ALLOWED_ORIGINS_ENV = [
    s.strip()
    for s in os.getenv(
        "ALLOWED_ORIGINS",
        "https://shimn8n.pe.kr,http://34.47.93.178:5510,http://localhost:5510,http://localhost:8080,http://localhost:3000,http://127.0.0.1:5510,http://127.0.0.1:8080",
    ).split(",")
    if s.strip()
]

ALLOW_NULL_ORIGIN = os.getenv("ALLOW_NULL_ORIGIN", "true").lower() == "true"
ALLOWED_ORIGINS = ALLOWED_ORIGINS_ENV if ALLOWED_ORIGINS_ENV else ["https://shimn8n.pe.kr"]

RATE_BUCKETS: Dict[str, Deque[float]] = defaultdict(deque)
RATE_BUCKETS_LOCK = asyncio.Lock()
REDIS_RATE_CLIENT = redis_asyncio.from_url(REDIS_URL, decode_responses=True) if (REDIS_URL and redis_asyncio) else None

@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    logger.info("DB initialized.")
    yield

app = FastAPI(title="Personalized Meal Guide API", version="0.3.0", lifespan=lifespan)


# ────────────────────────────────────────────────────────────
# CORS 미들웨어 (Authorization 헤더 허용 추가)
# ────────────────────────────────────────────────────────────
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request as StarletteRequest
from starlette.responses import Response as StarletteResponse

class FlexibleCORSMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: StarletteRequest, call_next):
        origin = request.headers.get("origin", "")
        is_allowed = (
            not origin
            or origin == "null"
            or origin in ALLOWED_ORIGINS
            or origin.startswith("http://localhost:")
            or origin.startswith("http://127.0.0.1:")
        )

        if request.method == "OPTIONS":
            headers = {
                "Access-Control-Allow-Origin": origin or "*",
                "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type, X-App-Key, Authorization",
                "Access-Control-Allow-Credentials": "true",
                "Access-Control-Max-Age": "86400",
            }
            return StarletteResponse(status_code=204, headers=headers)

        response = await call_next(request)

        if is_allowed and origin:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-App-Key, Authorization"
        elif is_allowed:
            response.headers["Access-Control-Allow-Origin"] = "*"

        return response

app.add_middleware(FlexibleCORSMiddleware)


# ────────────────────────────────────────────────────────────
# Pydantic 모델
# ────────────────────────────────────────────────────────────
class Demographics(BaseModel):
    age: conint(ge=1, le=120)
    gender: Literal["male", "female", "other"]


class HealthMetrics(BaseModel):
    glucose: Optional[float] = None
    hba1c: Optional[float] = None
    tchol: Optional[float] = None
    ldl: Optional[float] = None
    hdl: Optional[float] = None
    tg: Optional[float] = None
    ast: Optional[float] = None
    alt: Optional[float] = None
    hemoglobin: Optional[float] = None
    bp: Optional[float] = None
    bp_systolic: Optional[float] = None
    bp_diastolic: Optional[float] = None


class HealthExtractRequest(BaseModel):
    file_base64: str = Field(..., min_length=20)
    mime_type: str = Field(..., min_length=3)


class MealAnalyzeRequest(BaseModel):
    demographics: Demographics
    health: HealthMetrics = Field(default_factory=HealthMetrics)
    food_image_base64: Optional[str] = None
    food_image_mime: Optional[str] = None
    food_name_hint: Optional[str] = None
    ingredients_hint: Optional[str] = None


class RegisterReq(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    nickname: Optional[str] = ""


class LoginReq(BaseModel):
    email: EmailStr
    password: str


class RefreshReq(BaseModel):
    refresh_token: str = Field(..., min_length=20)


class ProfileSyncReq(BaseModel):
    profile: Optional[Dict[str, Any]] = None
    health: Optional[Dict[str, Any]] = None


class TossLoginReq(BaseModel):
    authorization_code: str = Field(..., min_length=4)
    referrer: str = Field(default="DEFAULT")


# ────────────────────────────────────────────────────────────
# 공용 헬퍼
# ────────────────────────────────────────────────────────────
def _model_dump(data: BaseModel) -> Dict[str, Any]:
    if hasattr(data, "model_dump"):
        return data.model_dump(exclude_none=True)
    return data.dict(exclude_none=True)


def _clean_text(value: Any, default: str = "", max_len: int = 300) -> str:
    if value is None:
        return default
    text = str(value).strip()
    if not text:
        return default
    if len(text) > max_len:
        return text[:max_len]
    return text


def _to_number(value: Any, default: float = 0.0, min_v: float = 0.0, max_v: float = 10000.0) -> float:
    try:
        n = float(value)
    except Exception:
        return default
    if n < min_v:
        return min_v
    if n > max_v:
        return max_v
    return n


def _extract_json(text: str) -> Dict[str, Any]:
    if not text:
        raise ValueError("empty model response")
    cleaned = re.sub(r"```json|```", "", text, flags=re.IGNORECASE).strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start >= 0 and end > start:
        cleaned = cleaned[start : end + 1]
    return json.loads(cleaned)


def _client_id(request: Request) -> str:
    xff = (request.headers.get("x-forwarded-for") or "").strip()
    if xff:
        return xff.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


async def _check_rate_limit_memory(client_id: str) -> None:
    now = time.time()
    cutoff = now - RATE_LIMIT_WINDOW_SECONDS
    async with RATE_BUCKETS_LOCK:
        bucket = RATE_BUCKETS[client_id]
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= RATE_LIMIT_PER_MINUTE:
            raise HTTPException(status_code=429, detail="요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.")
        bucket.append(now)


async def _check_rate_limit_redis(client_id: str) -> None:
    if not REDIS_RATE_CLIENT:
        await _check_rate_limit_memory(client_id)
        return
    bucket_id = int(time.time() // RATE_LIMIT_WINDOW_SECONDS)
    key = f"{REDIS_RATE_LIMIT_PREFIX}:{client_id}:{bucket_id}"
    try:
        count = await REDIS_RATE_CLIENT.incr(key)
        if count == 1:
            await REDIS_RATE_CLIENT.expire(key, RATE_LIMIT_WINDOW_SECONDS + 5)
        if count > RATE_LIMIT_PER_MINUTE:
            raise HTTPException(status_code=429, detail="요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.")
    except HTTPException:
        raise
    except Exception:
        logger.warning("Redis rate limit failed; fallback to memory limit.", exc_info=True)
        await _check_rate_limit_memory(client_id)


async def _check_rate_limit(client_id: str) -> None:
    if REDIS_RATE_CLIENT:
        await _check_rate_limit_redis(client_id)
        return
    await _check_rate_limit_memory(client_id)


async def verify_request_access(
    request: Request,
    x_app_key: Optional[str] = Header(default=None, alias="X-App-Key"),
) -> None:
    await _check_rate_limit(_client_id(request))
    if APP_API_KEY and x_app_key != APP_API_KEY:
        raise HTTPException(status_code=401, detail="인증에 실패했습니다.")


async def _call_openai(messages: List[Dict[str, Any]], max_tokens: int = 1200, model: Optional[str] = None) -> str:
    if not OPENAI_API_KEY:
        raise HTTPException(status_code=500, detail="AI 분석 서비스 설정 오류입니다.")

    selected_model = (model or OPENAI_MODEL_TEXT).strip() or OPENAI_MODEL_TEXT

    try:
        async with httpx.AsyncClient(timeout=90) as client:
            resp = await client.post(
                OPENAI_CHAT_URL,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {OPENAI_API_KEY}",
                },
                json={
                    "model": selected_model,
                    "messages": messages,
                    "temperature": 0.2,
                    "max_tokens": max_tokens,
                },
            )
    except UnicodeEncodeError:
        raise HTTPException(status_code=500, detail="AI 서비스 키 설정값 형식이 올바르지 않습니다.")
    except httpx.RequestError:
        raise HTTPException(status_code=502, detail="AI 분석 서비스 연결에 실패했습니다.")

    if resp.status_code >= 400:
        try:
            err = resp.json()
        except Exception:
            err = {"error": {"message": resp.text}}

        code = _clean_text(err.get("error", {}).get("code"), "")
        msg = _clean_text(err.get("error", {}).get("message"), "openai request failed", max_len=200)
        logger.warning("OpenAI error status=%s code=%s msg=%s", resp.status_code, code, msg)

        if code == "invalid_api_key":
            raise HTTPException(status_code=502, detail="AI 서비스 인증키가 유효하지 않습니다.")
        if code == "insufficient_quota":
            raise HTTPException(status_code=502, detail="AI 서비스 사용량 한도를 초과했습니다.")
        if "image" in msg.lower() or "vision" in msg.lower():
            raise HTTPException(status_code=502, detail="사진 분석에 실패했어요. 사진이 너무 크거나 지원하지 않는 형식일 수 있어요. JPG/PNG로 다시 시도해 주세요.")
        raise HTTPException(status_code=502, detail="AI 분석 서비스 응답 오류가 발생했습니다.")

    data = resp.json()
    return data.get("choices", [{}])[0].get("message", {}).get("content", "")


def _coerce_health_values(raw: Dict[str, Any]) -> Dict[str, float]:
    allowed = {
        "glucose", "hba1c", "tchol", "ldl", "hdl", "tg",
        "ast", "alt", "hemoglobin", "bp", "bp_systolic", "bp_diastolic",
    }
    result: Dict[str, float] = {}
    for key in allowed:
        if key not in raw:
            continue
        val = _to_number(raw[key], default=-1, min_v=0, max_v=1000)
        if val < 0:
            continue
        result[key] = round(val, 2)

    if "bp_systolic" not in result and "bp" in result:
        result["bp_systolic"] = result["bp"]
    return result


def _hemoglobin_threshold(gender: str) -> Dict[str, float]:
    if gender == "male":
        return {"warn": 13.0, "danger": 12.0}
    if gender == "female":
        return {"warn": 12.0, "danger": 11.0}
    return {"warn": 12.5, "danger": 11.5}


def _build_personal_rules(health: Dict[str, float], gender: str) -> List[str]:
    rules: List[str] = []

    glucose = health.get("glucose")
    if glucose is not None:
        if 100 <= glucose <= 125:
            rules.append("공복혈당이 전당뇨 범위라서 흰쌀밥보다 잡곡을 우선하고 단순당 섭취를 제한하세요.")
        elif glucose >= 126:
            rules.append("공복혈당이 높으니 당류와 정제 탄수화물은 강하게 줄이고 의료진 상담을 권장해요.")

    hba1c = health.get("hba1c")
    if hba1c is not None and hba1c >= 5.7:
        rules.append("당화혈색소 관리가 필요해요. 탄수화물 과다 섭취를 줄이고 식이섬유를 함께 드세요.")

    ldl = health.get("ldl")
    if ldl is not None and ldl >= 130:
        rules.append("LDL이 높아 포화지방/트랜스지방 음식은 주 2회 이하로 제한해 주세요.")

    tg = health.get("tg")
    if tg is not None and tg >= 150:
        rules.append("중성지방이 높아 탄수화물 과다 섭취와 음주를 줄이는 것이 우선입니다.")

    hdl = health.get("hdl")
    if hdl is not None and hdl <= 40:
        rules.append("HDL이 낮아 등푸른생선, 견과류, 올리브오일 계열 식품을 자주 포함해 주세요.")

    ast = health.get("ast")
    alt = health.get("alt")
    if (ast is not None and ast >= 40) or (alt is not None and alt >= 40):
        rules.append("간 수치가 높아 기름진 음식과 음주는 강하게 제한하는 쪽이 안전합니다.")

    hb = health.get("hemoglobin")
    if hb is not None:
        hb_th = _hemoglobin_threshold(gender)
        if hb <= hb_th["warn"]:
            rules.append("헤모글로빈이 낮은 편이라 철분 풍부 식품(살코기, 콩, 시금치)을 우선해 보세요.")

    bp_sys = health.get("bp_systolic")
    bp_dia = health.get("bp_diastolic")
    if bp_sys is not None and bp_dia is not None:
        if bp_sys >= 140 or bp_dia >= 90:
            rules.append("혈압이 높아 나트륨이 많은 국물·가공식품을 줄이고 꾸준한 관리가 필요해요.")
        elif bp_sys >= 120 or bp_dia >= 80:
            rules.append("혈압이 경계 범위라 짠 음식과 야식을 줄이면 도움이 됩니다.")
    elif bp_sys is not None:
        if bp_sys >= 140:
            rules.append("수축기 혈압이 높아 짠 음식과 가공식품 섭취를 줄여 보세요.")
        elif bp_sys >= 120:
            rules.append("혈압이 경계 범위라 짠 음식과 야식을 줄이면 도움이 됩니다.")

    return rules


# ────────────────────────────────────────────────────────────
# 전문가 지식 베이스 (프롬프트 주입용)
# ────────────────────────────────────────────────────────────
EXPERT_KNOWLEDGE = """
[전문가 식단 지식 베이스 통합본]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【핵심 원칙】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- 음식 자체보다 "어떤 맥락(공복/식후, 함께 먹는 것, 빈도)에서 먹느냐"가 더 중요하다
- 탄수화물+지방이 동시에 들어있는 식품 = 도파민 반응 강화 → 중독 위험
- 포만감 없이 혈당만 급격히 올리는 식품이 가장 위험하다
- 다이어트는 의지가 아닌 구조(환경, 먹는 순서, 노출 차단)로 해야 한다
- 칼로리 균형이론은 틀렸다: 같은 1,000kcal라도 혈당 반응이 완전히 다르다
- 혈당이 급격히 오르면 지방으로, 완만하게 오르면 근육으로 분배된다
- 수면 부족 시 무의식적으로 500~600kcal를 더 먹게 된다
- 식후 10~15분만 움직여도 혈당 피크를 20~23% 낮출 수 있다

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【3단계 다이어트 프로토콜】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1단계 (최소 2주): 초가공식품·당류 중독 끊기
   - 초가공식품·설탕·밀가루·빵 전면 차단
   - 계란·견과류·복합탄수화물을 더 먹어 포만감 유지
   - 공복 갈망이 오기 전에 미리 먹어 두기
   - 수면 충분히 확보 (코티졸↑ → 충동 폭식 위험)

2단계: 건강한 두 끼·세 끼 루틴 만들기
   - 초가공식품 없이 탄단지 균형 식사 세팅
   - 밥 구성: 백미 4 + 렌틸콩 2 + 귀리 2 + 현미 2 + 아마씨
   - 검은콩·잡곡 비율 30% 이상 유지

3단계: 공복 시간·근육량 관리
   - 근육량이 표준 이상일 때만 적용
   - 일주일에 1~2회, 18~20시간 금식
   - 자가포식 활성화 → 노화 억제

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【위험 음식 순위】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🥇 1위 콜라/가당음료: 초가공식품 중 사망률 기여 1위. 한 캔 당 40g — 혈중 당의 8배.
🥈 2위 시리얼: 정제 탄수화물+당. 단백질 거의 없음. 2차 식사 효과로 점심 혈당까지 흔들림.
🏆 TOP 4:
- 떡볶이: 정제 탄수화물 + 당 소스. 매운맛이 단맛을 감춤. 먹기 전 계란 2~3개 먼저.
- 앙버터빵: 포화지방×정제탄수화물×당 삼중 조합. 집에 두지 말 것.

TOP 8:
- 도넛/탕후루: 탄수화물 베이스라 포만감 낮음
- 생크림빵(편의점): 접근성이 최악
- 소금빵: 짠맛이 단맛을 가림
- 케이크: 이벤트성이라 빈도 낮음
- 쿨피스/가당음료: 떡볶이와 먹으면 혈당 스파이크 극대화
- 제로 이온음료: 하루 2~3병 이상 금지

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【주의 음식 — 맥락이 핵심】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- 라면: 계란+차슈 추가로 단백질 보강. 국물은 절반만.
- 삼겹살: 쌈+마늘+고추 OK. 후식 냉면 금지.
- 피자: 2~3조각 제한. 콜라 대신 탄산수. 루꼴라 토핑.
- 치킨: 구운치킨 > 프라이드 > 양념치킨. 파채 추가, 밥 비빔 금지.
- 햄버거: 연어·치킨 선택. 콜라 대신 아메리카노. 후식 사과·키위.
- 파스타: 듀럼밀 알덴테. 오일 파스타가 치즈 파스타보다 낫다.
- 마라탕: 국물·당면·치즈떡 제거. 버섯·두부·야채·고기 위주.
- 갈비탕/청국장: 단백질 풍부, 좋은 선택.
- 회덮밥: 야채 풍부, 생선 단백질 충분.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【추천 음식 & 조합】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- 잡곡밥(콩·렌틸·귀리·현미): 단백질 2배, 혈당 완만
- 그릭요거트(무가당): 탄수화물 전에 먼저 → 혈당 70~90% 안정
- 계란: 위험 음식 먹기 전 2~3개 먼저 → 과식 예방
- 견과류(한 줌=30g): HDL 개선. 공복 간식 최적
- 된장찌개+잡곡밥+닭가슴살+시금치: 최고의 한식 조합
- 사과·키위: 수용성 식이섬유 → 포화지방 흡착
- 두부/청국장: 식물성 단백질. 야식 대용으로도 안전
- 생선구이(삼치·고등어): 오메가3. 점심 최우선

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【혈당 관리 실전 팁】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- 공복에 초가공식품·당류 절대 금지
- 식사 순서: 채소·단백질 먼저 → 탄수화물 나중
- 식후 10~15분 걷기 → 혈당 피크 20~23% 감소
- 아침 단백질+식이섬유 → 점심 혈당까지 안정
- 복합탄수화물은 하루 100~130g 이상 유지 (근육 보호)
- 꼬들밥이 진밥보다 혈당을 덜 올림

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【제로음료 주의】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- 혈당은 안 올리지만 단맛 중독 뇌가 탄수화물 갈망 신호
- 하루 한두 캔 이상 습관적이면 삼가기
- 가장 좋은 음료: 물 > 탄산수 > 아메리카노 > 녹차

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【중년 남성 특별 경고】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- 술 + 야식(라면/국수) = 동맥경화 시한폭탄
- 알코올이 지방 산화 차단 → 탄수화물 야식이 100% 내장지방
- 10년 지속 시 뇌졸중·심혈관 사건 위험 급증
"""


def _build_meal_prompt(demo: Demographics, health: Dict[str, float], rules: List[str]) -> str:
    def _seasonal_context_kr() -> Dict[str, Any]:
        now_kst = datetime.now(ZoneInfo("Asia/Seoul"))
        month = now_kst.month
        if 3 <= month <= 5:
            return {"season": "봄", "ingredients": ["냉이", "달래", "봄동", "주꾸미"],
                    "dishes": ["냉이된장국", "달래비빔밥", "주꾸미 볶음"]}
        if 6 <= month <= 8:
            return {"season": "여름", "ingredients": ["오이", "토마토", "가지", "옥수수"],
                    "dishes": ["오이냉국", "가지볶음", "토마토 닭가슴살 샐러드"]}
        if 9 <= month <= 11:
            return {"season": "가을", "ingredients": ["버섯", "고구마", "무", "배"],
                    "dishes": ["버섯전골", "고등어 무조림", "고구마 샐러드"]}
        return {"season": "겨울", "ingredients": ["배추", "시금치", "대구", "무"],
                "dishes": ["배추된장국", "대구탕", "시금치 두부무침"]}

    def _age_food_context(age: int) -> Dict[str, str]:
        if 10 <= age <= 29:
            return {"group": "10~20대",
                    "guide": "편의점/식당에서 바로 선택 가능한 가공·조리식 중심으로 현실적인 대안을 제시"}
        if 30 <= age <= 59:
            return {"group": "30~50대", "guide": "직접 조리 식단과 식당 메뉴를 함께 제시"}
        if 60 <= age <= 69:
            return {"group": "60대", "guide": "저염·소화가 편한 직접 조리 식단 중심 + 식당 대안 함께 제시"}
        if age >= 70:
            return {"group": "70대 이상", "guide": "씹기 편한 조리법의 직접 조리 식단 중심 + 저염 식당 대안 함께 제시"}
        return {"group": "일반", "guide": "기본 균형식 중심으로 제안"}

    health_text = json.dumps(health, ensure_ascii=False) if health else "없음"
    rules_text = "\n".join(f"- {r}" for r in rules) if rules else "- 특이 위험 항목 없음"
    season_ctx = _seasonal_context_kr()
    age_ctx = _age_food_context(demo.age)

    return f"""당신은 개인 건강수치 기반 식단 가이드 전문가입니다.
반드시 JSON만 반환하세요. JSON 외 문장/마크다운/코드블럭은 금지입니다.
의료 진단/처방처럼 단정하지 말고, "참고용 가이드" 톤으로 답하세요.

사용자 기본정보:
- 나이: {demo.age}
- 성별: {demo.gender}

건강검진 수치:
{health_text}

필수 개인화 가이드:
{rules_text}

연령대 식사 가이드:
- 분류: {age_ctx["group"]}
- 작성 기준: {age_ctx["guide"]}

현재 제철 정보(한국 Asia/Seoul 기준):
- 계절: {season_ctx["season"]}
- 제철 식재료 예시: {", ".join(season_ctx["ingredients"])}
- 제철 요리 예시: {", ".join(season_ctx["dishes"])}

{EXPERT_KNOWLEDGE}

위 전문가 지식을 활용해 expert_comment 를 작성하세요:
- 이 음식이 위험한 이유 또는 괜찮은 이유를 맥락과 함께 2~3문장으로
- 사용자의 건강검진 수치와 연결해서 개인화
- 친근하고 솔직한 말투
- expert_risk: "danger" | "warn" | "ok" 중 하나
- 인명/방송/콘텐츠/출처명은 쓰지 마세요
- recommend_foods 는 4~6개로 작성하고, 최소 2개는 제철 식재료/제철 메뉴를 포함
- {age_ctx["group"]} 사용자 특성에 맞게 추천

아래 형식을 정확히 지키세요:
{{
  "food_name": "음식명",
  "calories": 0,
  "carbs": 0,
  "protein": 0,
  "fat": 0,
  "fiber": 0,
  "gi_level": "low|mid|high",
  "gi_score": 0,
  "sodium": 0,
  "expert_comment": "전문가 지식 기반 맞춤 코멘트 2~3문장",
  "expert_risk": "danger|warn|ok",
  "alerts": [
    {{
      "type": "warn|danger|good",
      "title": "알림 제목",
      "message": "건강검진 수치와 연결된 맞춤 설명"
    }}
  ],
  "recommend_foods": ["추천1", "추천2", "추천3"],
  "avoid_foods": ["주의1", "주의2"],
  "overall_score": 0
}}
"""


def _seasonal_reco_items_kr() -> List[str]:
    month = datetime.now(ZoneInfo("Asia/Seoul")).month
    if 3 <= month <= 5:
        return ["냉이된장국", "달래비빔밥", "주꾸미 볶음"]
    if 6 <= month <= 8:
        return ["오이냉국", "가지볶음", "토마토 샐러드"]
    if 9 <= month <= 11:
        return ["버섯전골", "고등어 무조림", "고구마 샐러드"]
    return ["배추된장국", "대구탕", "시금치 두부무침"]


def _age_reco_items(age: int) -> List[str]:
    if 10 <= age <= 29:
        return ["편의점 샐러드팩", "즉석 닭가슴살", "식당 순두부찌개"]
    if 30 <= age <= 59:
        return ["잡곡밥 + 생선구이", "두부 나물반찬", "식당 쌈밥정식"]
    if 60 <= age <= 69:
        return ["연두부 달걀찜", "맑은 생선탕", "들깨 버섯탕"]
    if age >= 70:
        return ["두부달걀국", "애호박볶음", "저염 생선조림"]
    return ["제철채소", "두부", "생선구이"]


def _merge_unique_texts(base: List[str], extras: List[str], max_items: int = 8) -> List[str]:
    merged: List[str] = []
    for item in (base or []) + (extras or []):
        text = _clean_text(item, "", 30)
        if not text or text in merged:
            continue
        merged.append(text)
        if len(merged) >= max_items:
            break
    return merged


def _sanitize_expert_comment_text(comment: str) -> str:
    text = _clean_text(comment, "", 400)
    if not text:
        return ""
    patterns = [
        r"우창윤\s*선생님?", r"우창윤", r"살찌지\s*않는\s*몸",
        r"범준에\s*물리다", r"배성재의\s*텐", r"전매추",
    ]
    for pat in patterns:
        text = re.sub(pat, "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s{2,}", " ", text).strip()
    return text


def _sanitize_analysis_result(parsed: Dict[str, Any], rules: List[str], age: int) -> Dict[str, Any]:
    carbs = round(_to_number(parsed.get("carbs"), default=0, min_v=0, max_v=400), 1)
    protein = round(_to_number(parsed.get("protein"), default=0, min_v=0, max_v=250), 1)
    fat = round(_to_number(parsed.get("fat"), default=0, min_v=0, max_v=250), 1)
    fiber = round(_to_number(parsed.get("fiber"), default=0, min_v=0, max_v=120), 1)

    calories = round(_to_number(parsed.get("calories"), default=0, min_v=0, max_v=3000), 0)
    estimated = round(carbs * 4 + protein * 4 + fat * 9 + fiber * 2, 0)
    if estimated > 0 and (calories <= 0 or calories < estimated * 0.45 or calories > estimated * 2.2):
        calories = estimated

    gi_score = int(round(_to_number(parsed.get("gi_score"), default=55, min_v=0, max_v=100), 0))
    gi_level = _clean_text(parsed.get("gi_level"), "", 10).lower()
    if gi_level not in {"low", "mid", "high"}:
        gi_level = "low" if gi_score <= 55 else "high" if gi_score >= 70 else "mid"

    sodium = int(round(_to_number(parsed.get("sodium"), default=0, min_v=0, max_v=10000), 0))
    overall_score = int(round(_to_number(parsed.get("overall_score"), default=50, min_v=0, max_v=100), 0))

    alerts_raw = parsed.get("alerts") if isinstance(parsed.get("alerts"), list) else []
    alerts: List[Dict[str, str]] = []
    for item in alerts_raw[:8]:
        if not isinstance(item, dict):
            continue
        t = _clean_text(item.get("type"), "warn", 10).lower()
        if t not in {"warn", "danger", "good"}:
            t = "warn"
        title = _clean_text(item.get("title"), "알림", 80)
        message = _clean_text(item.get("message"), "", 240)
        if not message:
            message = title
        alerts.append({"type": t, "title": title, "message": message})

    rec = parsed.get("recommend_foods") if isinstance(parsed.get("recommend_foods"), list) else []
    avoid = parsed.get("avoid_foods") if isinstance(parsed.get("avoid_foods"), list) else []
    recommend_foods = [_clean_text(x, "", 30) for x in rec if _clean_text(x, "", 30)][:8]
    recommend_foods = _merge_unique_texts(
        recommend_foods,
        _seasonal_reco_items_kr() + _age_reco_items(age),
        max_items=8,
    )
    avoid_foods = [_clean_text(x, "", 30) for x in avoid if _clean_text(x, "", 30)][:8]

    expert_comment = _sanitize_expert_comment_text(str(parsed.get("expert_comment") or ""))
    expert_risk_raw = _clean_text(parsed.get("expert_risk"), "warn", 10).lower()
    expert_risk = expert_risk_raw if expert_risk_raw in {"danger", "warn", "ok"} else "warn"

    return {
        "food_name": _clean_text(parsed.get("food_name"), "분석 음식", 80),
        "calories": int(calories),
        "carbs": carbs,
        "protein": protein,
        "fat": fat,
        "fiber": fiber,
        "gi_level": gi_level,
        "gi_score": gi_score,
        "sodium": sodium,
        "expert_comment": expert_comment,
        "expert_risk": expert_risk,
        "alerts": alerts,
        "recommend_foods": recommend_foods,
        "avoid_foods": avoid_foods,
        "overall_score": overall_score,
        "personal_rules": rules,
        "medical_disclaimer": "참고용 식단 가이드이며, 의료 진단·처방이 아닙니다. 건강 결정은 의료진과 상담하세요.",
    }


def _pdf_to_text(file_bytes: bytes) -> str:
    if PdfReader is None:
        return ""
    try:
        reader = PdfReader(BytesIO(file_bytes))
        text = "\n".join((page.extract_text() or "") for page in reader.pages[:5])
        return text.strip()
    except Exception:
        return ""


@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error at %s: %s", request.url.path, exc)
    return JSONResponse(status_code=500, content={"detail": "서버 내부 오류가 발생했습니다."})


# ────────────────────────────────────────────────────────────
# 기본 / 헬스체크
# ────────────────────────────────────────────────────────────
@app.get("/health")
def health_check() -> Dict[str, str]:
    return {"status": "ok"}


# ────────────────────────────────────────────────────────────
# 인증
# ────────────────────────────────────────────────────────────
@app.post("/api/auth/register")
async def register(
    req: RegisterReq,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_request_access),
):
    exists = (await db.execute(select(User).where(User.email == req.email))).scalar_one_or_none()
    if exists:
        raise HTTPException(status_code=409, detail="이미 가입된 이메일이에요.")
    user = User(
        email=req.email,
        password_hash=hash_password(req.password),
        nickname=(req.nickname or "")[:50],
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "nickname": user.nickname},
    }


@app.post("/api/auth/login")
async def login(
    req: LoginReq,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_request_access),
):
    user = (await db.execute(select(User).where(User.email == req.email))).scalar_one_or_none()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="이메일 또는 비밀번호가 맞지 않아요.")
    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "nickname": user.nickname},
    }


@app.post("/api/auth/refresh")
async def refresh_access_token(
    req: RefreshReq,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_request_access),
):
    user_id = decode_refresh_token(req.refresh_token)
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="계정을 찾을 수 없어요.")
    return {
        "access_token": create_access_token(user.id),
        "refresh_token": create_refresh_token(user.id),
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "nickname": user.nickname},
    }


@app.post("/api/auth/toss")
async def toss_login(
    req: TossLoginReq,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(verify_request_access),
):
    """토스 인앱 로그인 — 인가코드(authorizationCode)를 받아 JWT를 발급합니다.

    흐름:
    1. 앱(JS)에서 appLogin() → authorizationCode 획득
    2. 이 엔드포인트 호출 → 토스 서버에서 AccessToken 교환 (mTLS)
    3. 사용자 정보 조회 → userKey로 DB 조회/생성
    4. 자체 JWT(access + refresh) 반환
    """
    if not TOSS_CERT_PATH or not TOSS_KEY_PATH:
        raise HTTPException(
            status_code=503,
            detail="토스 로그인 설정이 완료되지 않았어요. 관리자에게 문의해 주세요. (TOSS_CERT_PATH / TOSS_KEY_PATH 미설정)",
        )

    toss_token: str = ""
    toss_user_key: Optional[int] = None

    try:
        # ── Step 1: 인가코드 → AccessToken ──────────────────────
        async with httpx.AsyncClient(
            cert=(TOSS_CERT_PATH, TOSS_KEY_PATH),
            timeout=15,
        ) as client:
            token_resp = await client.post(
                f"{TOSS_BASE_URL}/api-partner/v1/apps-in-toss/user/oauth2/generate-token",
                json={"authorizationCode": req.authorization_code, "referrer": req.referrer},
                headers={"Content-Type": "application/json"},
            )

        if token_resp.status_code != 200:
            logger.warning("Toss token exchange failed: %s %s", token_resp.status_code, token_resp.text[:200])
            raise HTTPException(status_code=401, detail="토스 인증에 실패했어요. 다시 로그인해 주세요.")

        token_data = token_resp.json()
        success = token_data.get("success") or {}
        toss_token = (success.get("accessToken") or "").strip()
        if not toss_token:
            raise HTTPException(status_code=401, detail="토스에서 토큰을 받지 못했어요.")

        # ── Step 2: 사용자 정보 조회 ─────────────────────────────
        async with httpx.AsyncClient(
            cert=(TOSS_CERT_PATH, TOSS_KEY_PATH),
            timeout=15,
        ) as client:
            me_resp = await client.get(
                f"{TOSS_BASE_URL}/api-partner/v1/apps-in-toss/user/oauth2/login-me",
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {toss_token}",
                },
            )

        if me_resp.status_code != 200:
            logger.warning("Toss user-info failed: %s %s", me_resp.status_code, me_resp.text[:200])
            raise HTTPException(status_code=401, detail="토스 사용자 정보를 가져오지 못했어요.")

        me_data = me_resp.json().get("success") or {}
        toss_user_key = me_data.get("userKey")
        if not toss_user_key:
            raise HTTPException(status_code=401, detail="토스 사용자 식별값을 받지 못했어요.")

    except HTTPException:
        raise
    except Exception:
        logger.exception("Toss OAuth 통신 오류")
        raise HTTPException(status_code=502, detail="토스 서버와 통신하는 중 오류가 발생했어요.")
    finally:
        toss_token = ""  # 메모리에서 즉시 제거

    # ── Step 3: DB에서 유저 조회 / 자동 생성 ────────────────────
    user = (
        await db.execute(select(User).where(User.toss_user_key == toss_user_key))
    ).scalar_one_or_none()

    if user is None:
        # 최초 토스 로그인 → 계정 자동 생성 (비밀번호 없음)
        import secrets
        user = User(
            email=f"toss_{toss_user_key}@toss.local",  # placeholder — 실제 이메일은 암호화 복호화 필요
            password_hash=hash_password(secrets.token_hex(32)),  # 비밀번호 로그인 불가 처리
            nickname="토스 사용자",
            toss_user_key=toss_user_key,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        logger.info("New Toss user created: id=%s toss_key=%s", user.id, toss_user_key)

    return {
        "access_token": create_access_token(user.id),
        "refresh_token": create_refresh_token(user.id),
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "nickname": user.nickname},
    }


class TossAnonymousReq(BaseModel):
    """앱인토스 SDK의 getAnonymousKey()로 받은 익명 유저 식별키 기반 로그인 요청.

    앱인토스 Web SDK(비게임, SDK 2.4.5+)에서 getAnonymousKey()를 호출하면
    미니앱별 고유 해시 키가 반환됩니다. 이 키를 서버에 전달해 유저를 식별하고,
    자체 JWT를 발급합니다. 별도 회원가입/비밀번호 없이 토스 앱 진입 시 자동 로그인됩니다.

    주의: 샌드박스 환경에서는 mock 값이 반환되므로 QR 코드 테스트로 최종 확인하세요.
    """
    toss_anonymous_key: str


@app.post("/api/auth/toss-anonymous")
async def login_toss_anonymous(req: TossAnonymousReq, db: AsyncSession = Depends(get_db)):
    """앱인토스 익명 유저 식별키 기반 자동 로그인.

    - 앱인토스 Web SDK의 getAnonymousKey() 반환값을 수신합니다.
    - toss_user_key 컬럼을 익명 키의 해시값으로 사용해 유저를 조회/생성합니다.
    - 최초 진입 시 계정을 자동 생성하고 JWT를 반환합니다.

    흐름:
      클라이언트 → getAnonymousKey() → 이 엔드포인트 → JWT 반환
    """
    import hashlib
    if not req.toss_anonymous_key or len(req.toss_anonymous_key) < 8:
        raise HTTPException(status_code=400, detail="유효하지 않은 익명 키예요.")

    # 익명 키를 정수 해시로 변환해 toss_user_key 컬럼에 저장
    # (기존 OAuth userKey와 컬럼을 공유하되 충돌 방지를 위해 음수 범위 사용)
    key_hash = int(hashlib.sha256(f"anon:{req.toss_anonymous_key}".encode()).hexdigest(), 16)
    # 32비트 양수 범위로 제한 후 음수 범위로 이동해 OAuth userKey와 구분
    anon_id = -(key_hash % (2**31))

    user = (
        await db.execute(select(User).where(User.toss_user_key == anon_id))
    ).scalar_one_or_none()

    if user is None:
        import secrets
        user = User(
            email=f"toss_anon_{abs(anon_id)}@toss.local",
            password_hash=hash_password(secrets.token_hex(32)),
            nickname="토스 사용자",
            toss_user_key=anon_id,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        logger.info("New Toss anonymous user created: id=%s anon_hash=%s", user.id, anon_id)

    return {
        "access_token": create_access_token(user.id),
        "refresh_token": create_refresh_token(user.id),
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "nickname": user.nickname},
    }


@app.get("/api/auth/me")
async def me(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "nickname": user.nickname,
        "profile": user.profile_json or {},
        "health": user.health_json or {},
    }


@app.post("/api/me/sync")
async def sync_profile(
    req: ProfileSyncReq,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if req.profile is not None:
        user.profile_json = req.profile
    if req.health is not None:
        user.health_json = _coerce_health_values(req.health)
    await db.commit()
    return {"ok": True, "profile": user.profile_json, "health": user.health_json}


@app.get("/api/user/profile")
async def get_user_profile(user: User = Depends(get_current_user)):
    return {"profile": user.profile_json or {}, "health": user.health_json or {}}


@app.put("/api/user/profile")
async def put_user_profile(
    req: ProfileSyncReq,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if req.profile is not None:
        user.profile_json = req.profile
    if req.health is not None:
        user.health_json = _coerce_health_values(req.health)
    await db.commit()
    return {"ok": True, "profile": user.profile_json or {}, "health": user.health_json or {}}


# ────────────────────────────────────────────────────────────
# 분석 기록
# ────────────────────────────────────────────────────────────
@app.get("/api/history")
async def list_history(
    limit: int = 50,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    limit = max(1, min(limit, 100))
    rows = (await db.execute(
        select(AnalysisHistory)
        .where(AnalysisHistory.user_id == user.id)
        .order_by(AnalysisHistory.created_at.desc())
        .limit(limit)
    )).scalars().all()
    return {"items": [{
        "id": r.id,
        "created_at": r.created_at.isoformat(),
        "food_name": r.food_name,
        "calories": r.calories,
        "overall_score": r.overall_score,
        "gi_level": r.gi_level,
        "result": r.result_json,
    } for r in rows]}


@app.delete("/api/history/{item_id}")
async def delete_history(
    item_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = (await db.execute(
        select(AnalysisHistory).where(
            AnalysisHistory.id == item_id,
            AnalysisHistory.user_id == user.id,
        )
    )).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="기록을 찾을 수 없어요.")
    await db.delete(row)
    await db.commit()
    return {"ok": True}


def _summarize_history_rows(rows: List[AnalysisHistory]) -> Dict[str, Any]:
    by_day: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {
            "count": 0,
            "calories": 0.0,
            "overall_score": 0.0,
            "carbs": 0.0,
            "protein": 0.0,
            "fat": 0.0,
            "fiber": 0.0,
        }
    )

    total_count = 0
    total_cal = 0.0
    total_score = 0.0
    total_carbs = 0.0
    total_protein = 0.0
    total_fat = 0.0
    total_fiber = 0.0

    for row in rows:
        total_count += 1
        cal = float(row.calories or 0)
        score = float(row.overall_score or 0)
        result = row.result_json if isinstance(row.result_json, dict) else {}
        carbs = float(_to_number(result.get("carbs"), 0, 0, 1000))
        protein = float(_to_number(result.get("protein"), 0, 0, 1000))
        fat = float(_to_number(result.get("fat"), 0, 0, 1000))
        fiber = float(_to_number(result.get("fiber"), 0, 0, 1000))

        total_cal += cal
        total_score += score
        total_carbs += carbs
        total_protein += protein
        total_fat += fat
        total_fiber += fiber

        day_key = row.created_at.date().isoformat()
        bucket = by_day[day_key]
        bucket["count"] += 1
        bucket["calories"] += cal
        bucket["overall_score"] += score
        bucket["carbs"] += carbs
        bucket["protein"] += protein
        bucket["fat"] += fat
        bucket["fiber"] += fiber

    daily = []
    for day in sorted(by_day.keys()):
        bucket = by_day[day]
        cnt = max(int(bucket["count"]), 1)
        daily.append(
            {
                "date": day,
                "count": int(bucket["count"]),
                "avg_calories": round(bucket["calories"] / cnt, 1),
                "avg_overall_score": round(bucket["overall_score"] / cnt, 1),
                "avg_carbs": round(bucket["carbs"] / cnt, 1),
                "avg_protein": round(bucket["protein"] / cnt, 1),
                "avg_fat": round(bucket["fat"] / cnt, 1),
                "avg_fiber": round(bucket["fiber"] / cnt, 1),
            }
        )

    denom = max(total_count, 1)
    return {
        "count": total_count,
        "avg_calories": round(total_cal / denom, 1) if total_count else 0.0,
        "avg_overall_score": round(total_score / denom, 1) if total_count else 0.0,
        "avg_carbs": round(total_carbs / denom, 1) if total_count else 0.0,
        "avg_protein": round(total_protein / denom, 1) if total_count else 0.0,
        "avg_fat": round(total_fat / denom, 1) if total_count else 0.0,
        "avg_fiber": round(total_fiber / denom, 1) if total_count else 0.0,
        "daily": daily,
    }


@app.get("/api/stats/weekly")
async def weekly_stats(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cutoff = datetime.utcnow() - timedelta(days=7)
    rows = (await db.execute(
        select(AnalysisHistory)
        .where(AnalysisHistory.user_id == user.id, AnalysisHistory.created_at >= cutoff)
        .order_by(AnalysisHistory.created_at.asc())
    )).scalars().all()
    summary = _summarize_history_rows(rows)
    return {"period": "weekly", "days": 7, **summary}


@app.get("/api/stats/monthly")
async def monthly_stats(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cutoff = datetime.utcnow() - timedelta(days=30)
    rows = (await db.execute(
        select(AnalysisHistory)
        .where(AnalysisHistory.user_id == user.id, AnalysisHistory.created_at >= cutoff)
        .order_by(AnalysisHistory.created_at.asc())
    )).scalars().all()
    summary = _summarize_history_rows(rows)
    return {"period": "monthly", "days": 30, **summary}


# ────────────────────────────────────────────────────────────
# 건강검진 수치 추출
# ────────────────────────────────────────────────────────────
@app.post("/api/health/extract")
async def extract_health(req: HealthExtractRequest, _: None = Depends(verify_request_access)) -> Dict[str, Any]:
    mime = req.mime_type.lower()
    content: List[Dict[str, Any]] = []
    file_bytes: Optional[bytes] = None
    text = ""
    raw = ""
    parsed: Dict[str, Any] = {}

    try:
        if mime.startswith("image/"):
            content = [
                {"type": "text", "text": "건강검진 결과지 이미지에서 수치만 JSON으로 추출해줘."},
                {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{req.file_base64}"}},
            ]
        elif mime == "application/pdf":
            try:
                file_bytes = base64.b64decode(req.file_base64)
            except Exception:
                raise HTTPException(status_code=400, detail="Invalid base64 PDF payload")
            text = _pdf_to_text(file_bytes)
            if len(text) < 20:
                raise HTTPException(
                    status_code=422,
                    detail="PDF 텍스트 추출이 어려워요. 스캔본은 이미지(JPG/PNG)로 업로드해 주세요.",
                )
            content = [{"type": "text", "text": f"아래 건강검진 결과 텍스트에서 수치만 JSON으로 추출해줘.\n{text}"}]
        else:
            raise HTTPException(status_code=400, detail="지원하지 않는 파일 형식입니다.")

        system_prompt = """건강검진 결과에서 숫자 수치만 추출해 JSON으로 반환하세요.
없는 항목은 생략하고, 단위/문자 제거 후 숫자만 넣으세요.
출력 형식:
{
  \"glucose\": 0, \"hba1c\": 0, \"tchol\": 0, \"ldl\": 0, \"hdl\": 0, \"tg\": 0,
  \"ast\": 0, \"alt\": 0, \"hemoglobin\": 0,
  \"bp_systolic\": 0, \"bp_diastolic\": 0, \"bp\": 0
}
JSON 외 텍스트 금지."""

        model_for_extract = OPENAI_MODEL_VISION if mime.startswith("image/") else OPENAI_MODEL_TEXT
        raw = await _call_openai(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": content},
            ],
            max_tokens=450,
            model=model_for_extract,
        )

        try:
            parsed = _extract_json(raw)
        except Exception:
            raise HTTPException(status_code=502, detail="모델 응답을 해석하지 못했어요.")

        return {"health": _coerce_health_values(parsed)}
    finally:
        req.file_base64 = ""
        file_bytes = b""
        text = ""
        raw = ""
        content.clear()
        parsed.clear()


# ────────────────────────────────────────────────────────────
# 식단 분석 (로그인 시 자동 저장)
# ────────────────────────────────────────────────────────────
@app.post("/api/meal/analyze")
async def analyze_meal(
    req: MealAnalyzeRequest,
    _: None = Depends(verify_request_access),
    user: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    if not req.food_image_base64 and not req.food_name_hint and not req.ingredients_hint:
        raise HTTPException(status_code=400, detail="음식 사진 또는 음식명/재료 텍스트가 필요합니다.")

    health_dict: Dict[str, float] = {}
    rules: List[str] = []
    prompt = ""
    user_content: List[Dict[str, Any]] = []
    raw = ""
    parsed: Dict[str, Any] = {}
    result: Optional[Dict[str, Any]] = None
    saved_id: Optional[int] = None

    try:
        health_dict = _coerce_health_values(_model_dump(req.health))
        rules = _build_personal_rules(health_dict, req.demographics.gender)
        prompt = _build_meal_prompt(req.demographics, health_dict, rules)

        if req.food_name_hint:
            user_content.append({"type": "text", "text": f"음식명 입력: {req.food_name_hint}"})
        if req.ingredients_hint:
            user_content.append({"type": "text", "text": f"재료/설명 입력: {req.ingredients_hint}"})

        if req.food_image_base64:
            mime = (req.food_image_mime or "image/jpeg").lower()
            if not mime.startswith("image/"):
                mime = "image/jpeg"
            try:
                base64.b64decode(req.food_image_base64[:64], validate=False)
            except Exception:
                raise HTTPException(status_code=400, detail="음식 사진 데이터 형식이 올바르지 않아요. 다시 업로드해 주세요.")
            user_content.append({
                "type": "image_url",
                "image_url": {"url": f"data:{mime};base64,{req.food_image_base64}"},
            })

        user_content.append({"type": "text", "text": "개인 수치 기반으로 오늘 식사의 위험/장점/대체식품을 명확히 설명해줘."})

        model_for_meal = OPENAI_MODEL_VISION if req.food_image_base64 else OPENAI_MODEL_TEXT
        raw = await _call_openai(
            messages=[
                {"role": "system", "content": prompt},
                {"role": "user", "content": user_content},
            ],
            max_tokens=1200,
            model=model_for_meal,
        )

        try:
            parsed = _extract_json(raw)
        except Exception:
            raise HTTPException(status_code=502, detail="모델 응답을 해석하지 못했어요.")

        result = _sanitize_analysis_result(parsed, rules, req.demographics.age)

        # 로그인한 사용자라면 기록을 DB에 자동 저장
        if user is not None:
            try:
                row = AnalysisHistory(
                    user_id=user.id,
                    food_name=result["food_name"],
                    calories=int(result["calories"]),
                    overall_score=int(result["overall_score"]),
                    gi_level=result["gi_level"],
                    result_json=result,
                )
                db.add(row)
                await db.commit()
                await db.refresh(row)
                saved_id = row.id
            except Exception:
                logger.exception("기록 저장 실패 — 분석 결과는 반환합니다.")
                await db.rollback()

        return {"result": result, "saved_id": saved_id}
    finally:
        req.food_image_base64 = None
        req.food_name_hint = None
        req.ingredients_hint = None
        prompt = ""
        raw = ""
        user_content.clear()
        health_dict.clear()
        rules.clear()
        parsed.clear()
