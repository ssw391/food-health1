#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_FILE="$SCRIPT_DIR/app.pid"
PORT=8010

if [ ! -f "$PID_FILE" ]; then
    echo "⚠️  PID 파일이 없습니다. 포트로 직접 확인합니다."
    PID=$(lsof -ti tcp:"$PORT" 2>/dev/null)
else
    PID=$(cat "$PID_FILE")
fi

if [ -n "$PID" ]; then
    echo "🛑 서버를 종료합니다. (PID: $PID)"
    kill "$PID"
    sleep 2
    
    # 종료되지 않았으면 강제 종료
    if kill -0 "$PID" 2>/dev/null; then
        echo "⚠️  강제 종료 시도..."
        kill -9 "$PID"
    fi
    echo "✅ 종료 완료."
else
    echo "ℹ️  실행 중인 서버 프로세스가 없습니다."
fi

rm -f "$PID_FILE"