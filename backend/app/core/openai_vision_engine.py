import os
import sys
import json
import base64
import time
import logging
from typing import Dict, Any
from dotenv import load_dotenv

try:
    from openai import OpenAI
except ImportError:
    OpenAI = None

load_dotenv()

logger = logging.getLogger(__name__)

def log_stream(msg: str):
    sys.stdout.write(msg + "\n")
    sys.stdout.flush()

DEFAULT_STORAGE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "db", "extracted_json")

class OpenAiVisionEngine:
    """
    AI Vision Document Intelligence Engine.
    Reads document pixels from uploaded images/PDFs and returns
    structured JSON fields & text lines.
    """

    def __init__(self, storage_dir: str = None):
        if not storage_dir:
            self.storage_dir = DEFAULT_STORAGE_DIR
        else:
            self.storage_dir = os.path.abspath(storage_dir)
        os.makedirs(self.storage_dir, exist_ok=True)
        self.api_key = os.getenv("OPENAI_API_KEY", "")
        self.client = None
        if self.api_key and OpenAI is not None:
            try:
                self.client = OpenAI(api_key=self.api_key)
                log_stream("[OK] AI Vision Document Intelligence Engine initialized")
            except Exception as e:
                log_stream(f"[NOTE] Vision Engine Client Init Note: {e}")

    def extract_document(self, file_path: str, filename: str) -> Dict[str, Any]:
        log_stream(f"[INFO] [AI VISION ENGINE] Opening uploaded file: {filename}")
        
        if not os.path.exists(file_path):
            log_stream(f"[NOTE] File path not found: {file_path}")
            return {"error": "File not found", "file_name": filename}

        with open(file_path, "rb") as img_f:
            base64_str = base64.b64encode(img_f.read()).decode("utf-8")

        mime_type = "image/jpeg"
        if filename.lower().endswith(".png"):
            mime_type = "image/png"
        elif filename.lower().endswith(".webp"):
            mime_type = "image/webp"

        image_url = f"data:{mime_type};base64,{base64_str}"

        log_stream("[INFO] [AI VISION ENGINE] Sending document image pixels to Neural Vision API...")
        
        prompt_text = (
            "You are an expert Document Intelligence AI for motor insurance claims. "
            "Examine this document image pixel-by-pixel. Extract ALL printed text lines and structured key-value fields. "
            "Return a strictly valid JSON object with the following schema:\n"
            "{\n"
            "  \"document_type\": \"RC_BOOK\" | \"DRIVING_LICENCE\" | \"CLAIM_FORM\" | \"POLICY\",\n"
            "  \"confidence_score\": 0.99,\n"
            "  \"extracted_text_lines\": [\"Line 1...\", \"Line 2...\"],\n"
            "  \"extracted_fields\": {\n"
            "    \"registration_number\": \"...\",\n"
            "    \"policy_number\": \"...\",\n"
            "    \"driving_licence_number\": \"...\",\n"
            "    \"claimant_name\": \"...\",\n"
            "    \"vehicle_model\": \"...\",\n"
            "    \"chassis_number\": \"...\",\n"
            "    \"engine_number\": \"...\",\n"
            "    \"incident_date\": \"...\",\n"
            "    \"incident_location\": \"...\"\n"
            "  }\n"
            "}"
        )

        if not self.client:
            log_stream("[NOTE] OpenAI client not configured, returning empty extraction.")
            return {
                "file_name": filename,
                "engine": "AI Vision Document Engine v1.0",
                "status": "SKIPPED",
                "extracted_json": {},
                "raw_text_content": "",
                "extracted_fields": {}
            }

        try:
            start_t = time.time()
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt_text},
                            {"type": "image_url", "image_url": {"url": image_url}}
                        ]
                    }
                ],
                response_format={"type": "json_object"},
                temperature=0.1
            )
            elapsed = time.time() - start_t
            log_stream(f"[OK] [AI VISION] Vision response received in {elapsed:.2f}s")

            content_raw = response.choices[0].message.content
            extracted_data = json.loads(content_raw)

            lines = extracted_data.get("extracted_text_lines", [])
            log_stream("-" * 80)
            log_stream(f"[INFO] DETECTED {len(lines)} LINES FROM YOUR FILE:")
            for idx, line in enumerate(lines, 1):
                log_stream(f'   [LINE {idx:02d}/{len(lines):02d}] -> "{line}"')
            log_stream("-" * 80)

            result_payload = {
                "file_name": filename,
                "engine": "AI Vision Document Engine v1.0",
                "status": "SUCCESS",
                "extracted_json": extracted_data,
                "raw_text_content": "\n".join(lines),
                "extracted_fields": extracted_data.get("extracted_fields", {})
            }

            json_path = os.path.join(self.storage_dir, f"{filename}_extracted.json")
            with open(json_path, "w") as f:
                json.dump(result_payload, f, indent=2)

            log_stream(f"[OK] Saved real Vision extracted JSON to: app/db/extracted_json/{filename}_extracted.json")
            return result_payload

        except Exception as e:
            log_stream(f"[NOTE] Vision API Error: {e}")
            return {
                "file_name": filename,
                "engine": "AI Vision Document Engine v1.0",
                "error": str(e)
            }

openai_vision_engine = OpenAiVisionEngine()
