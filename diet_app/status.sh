#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_FILE="$SCRIPT_DIR/app.pid"
LOG_FILE="$SCRIPT_DIR/app.log"
PORT=8010

echo "--- 서버 상태 확인 ---"
PID=$(lsof -ti tcp:"$PORT" 2>/dev/null)

if [ -n "$PID" ]; then
    echo "🟢 RUNNING (PID: $PID, Port: $PORT)"
else
    echo "🔴 STOPPED"
fi

echo ""
echo "--- 최근 로그 (최근 20줄) ---"
if [ -f "$LOG_FILE" ]; then
    tail -n 20 "$LOG_FILE"
else
    echo "로그 파일이 존재하지 않습니다."
fi