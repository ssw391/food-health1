#!/bin/bash

# =============================================
#  diet_app 통합 시작 스크립트
# =============================================

# 1. 경로 설정 (절대 경로로 고정)
ROOT_DIR="/srv/healthlife/diet_app"
BACKEND_DIR="$ROOT_DIR/backend"
PID_FILE="$ROOT_DIR/app.pid"
LOG_FILE="$ROOT_DIR/app.log"
PORT=8010

# 2. 가상환경(diet_env) 위치 자동 탐색
if [ -d "$ROOT_DIR/diet_env" ]; then
    VENV_PATH="$ROOT_DIR/diet_env"
elif [ -d "$BACKEND_DIR/diet_env" ]; then
    VENV_PATH="$BACKEND_DIR/diet_env"
else
    # 현재 활성화된 가상환경 경로를 강제로 가져옴
    VENV_PATH="$VIRTUAL_ENV"
fi

if [ -z "$VENV_PATH" ]; then
    echo "❌ 가상환경(diet_env) 위치를 찾을 수 없습니다."
    exit 1
fi

# 3. 이미 실행 중인지 확인
if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if kill -0 "$PID" 2>/dev/null; then
        echo "✅ 이미 서버가 실행 중입니다. (PID: $PID)"
        exit 0
    else
        rm -f "$PID_FILE"
    fi
fi

# 4. 가상환경 활성화 및 실행
echo "💡 가상환경 경로: $VENV_PATH"
source "$VENV_PATH/bin/activate"

echo "📂 Backend 폴더로 이동: $BACKEND_DIR"
cd "$BACKEND_DIR" || exit 1

# 5. 서버 실행 (nohup)
echo "🚀 서버를 시작합니다 (Port: $PORT)..."
nohup uvicorn main:app \
    --host 0.0.0.0 \
    --port "$PORT" \
    --no-access-log \
    >> "$LOG_FILE" 2>&1 &

PID=$!
echo "$PID" > "$PID_FILE"

sleep 2
if kill -0 "$PID" 2>/dev/null; then
    echo "✨ 서버 시작 성공! (PID: $PID)"
    echo "📊 상태 확인: ./status.sh"
else
    echo "❌ 서버 시작 실패. 로그를 확인하세요: tail -n 50 $LOG_FILE"
fi