#!/usr/bin/env bash
set -euo pipefail

# 1-Command GCP Cloud Run Deployment for Kine
# Usage: ./deploy-cloudrun.sh <GCP_PROJECT_ID> [REGION]

PROJECT_ID="${1:-}"
REGION="${2:-asia-south1}"
SERVICE_NAME="kine-studio"

if [[ -z "$PROJECT_ID" ]]; then
  echo "Usage: ./deploy-cloudrun.sh <GCP_PROJECT_ID> [REGION]"
  exit 1
fi

if [[ -f .env ]]; then
  set -a
  source .env
  set +a
fi

gcloud run deploy "$SERVICE_NAME" \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --source . \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 4 \
  --set-env-vars "NODE_ENV=production,PRIMARY_LLM_PROVIDER=${PRIMARY_LLM_PROVIDER:-gemini},GEMINI_MODEL=${GEMINI_MODEL:-gemini-3.5-flash-lite},GROQ_MODEL=${GROQ_MODEL:-openai/gpt-oss-120b},DEMO_PAYMENTS_MODE=${DEMO_PAYMENTS_MODE:-true},GEMINI_API_KEY=${GEMINI_API_KEY:-},GROQ_API_KEY=${GROQ_API_KEY:-}"
