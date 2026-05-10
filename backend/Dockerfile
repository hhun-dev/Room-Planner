FROM python:3.12-slim

# unstructured 가 import 시점에 다음 system 라이브러리들을 호출:
#   - python-magic → libmagic1
#   - unstructured_inference → cv2 (opencv-python, non-headless) → libGL, libglib, X11 stack
# (PDF 파싱 실제 실행은 운영에서 안 함 — 색인은 로컬에서 미리 수행)
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
    libmagic1 \
    libgl1 \
    libglib2.0-0 \
    libxcb1 \
    libxext6 \
    libsm6 \
    libxrender1 \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY pyproject.toml ./
COPY app ./app

RUN pip install --no-cache-dir .

# Cloud Run 이 PORT 환경변수를 자동 주입(기본 8080). shell form 으로 확장.
ENV PORT=8080
EXPOSE 8080

CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --proxy-headers --forwarded-allow-ips="*"
