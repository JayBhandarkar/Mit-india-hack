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
                log_stream(f"⚠️ Vision Engine Client Init Note: {e}")

    # ── PDF → image conversion ───────────────────────────────────────────────

    @staticmethod
    def _pdf_to_base64_images(file_path: str) -> list[tuple[str, str]]:
        """
        Convert every page of a PDF to a PNG image encoded as base64.
        Returns a list of (base64_str, mime_type) tuples — one per page.
        Uses PyMuPDF (fitz) which is a pure-Python wheel with no external deps.
        """
        try:
            import fitz  # PyMuPDF
        except ImportError:
            raise RuntimeError(
                "PyMuPDF is required to process PDF files. "
                "Install it with: pip install pymupdf"
            )

        doc = fitz.open(file_path)
        pages: list[tuple[str, str]] = []
        for page_num in range(len(doc)):
            page = doc[page_num]
            # Render at 2× DPI (144 dpi) for good OCR resolution
            mat = fitz.Matrix(2.0, 2.0)
            pix = page.get_pixmap(matrix=mat)
            img_bytes = pix.tobytes("png")
            b64 = base64.b64encode(img_bytes).decode("utf-8")
            pages.append((b64, "image/png"))
        doc.close()
        log_stream(f"📄 [PDF→IMG] Converted {len(pages)} page(s) from PDF to PNG")
        return pages

    def extract_document(self, file_path: str, filename: str) -> Dict[str, Any]:
        log_stream(f"⚡ [AI VISION ENGINE] Opening uploaded file: {filename}")

        if not os.path.exists(file_path):
            log_stream(f"[NOTE] File path not found: {file_path}")
            return {"error": "File not found", "file_name": filename}

        fname_lower = filename.lower()
        is_pdf = fname_lower.endswith(".pdf")

        # ── Build list of (base64, mime_type) tuples ────────────────────
        if is_pdf:
            log_stream("📄 [AI VISION ENGINE] PDF detected — converting pages to images…")
            try:
                image_pages = self._pdf_to_base64_images(file_path)
            except Exception as conv_err:
                log_stream(f"❌ PDF conversion failed: {conv_err}")
                return {
                    "file_name": filename,
                    "engine": "AI Vision Document Engine v1.0",
                    "error": f"PDF conversion failed: {conv_err}",
                }
        else:
            # Plain image file
            with open(file_path, "rb") as img_f:
                base64_str = base64.b64encode(img_f.read()).decode("utf-8")

            if fname_lower.endswith(".png"):
                mime_type = "image/png"
            elif fname_lower.endswith(".webp"):
                mime_type = "image/webp"
            elif fname_lower.endswith(".gif"):
                mime_type = "image/gif"
            else:
                mime_type = "image/jpeg"

            image_pages = [(base64_str, mime_type)]

        # ── Build content blocks (one per page, max 4 to stay within limits) ──
        image_pages = image_pages[:4]   # OpenAI allows up to 10 images; cap at 4 for speed/cost
        image_content_blocks = [
            {
                "type": "image_url",
                "image_url": {"url": f"data:{mime};base64,{b64}", "detail": "high"},
            }
            for b64, mime in image_pages
        ]
        page_note = f" ({len(image_pages)} page(s))" if is_pdf else ""
        log_stream(f"⚡ [AI VISION ENGINE] Sending document{page_note} to Neural Vision API…")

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
                            *image_content_blocks,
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

    # ── Constants used by the damage vision stage ───────────────────────────

    VALID_SEVERITY = {"minor", "moderate", "severe", "unknown"}

    VALID_PARTS = {
        "front_bumper", "rear_bumper", "hood", "bonnet",
        "front_left_fender", "front_right_fender",
        "rear_left_fender", "rear_right_fender",
        "front_left_door", "front_right_door",
        "rear_left_door", "rear_right_door",
        "windshield", "rear_glass",
        "left_headlight", "right_headlight",
        "left_tail_light", "right_tail_light",
        "side_mirror", "roof", "trunk",
        "wheel", "tire", "other", "unknown",
    }

    DAMAGE_SYSTEM_PROMPT = (
        "You are an AI vehicle damage assessment assistant for motor insurance.\n\n"
        "Analyze the provided accident image and the detected damage regions from the YOLO model.\n\n"
        "Identify only damage that is visually supported by the image.\n\n"
        "For every visible damage:\n"
        "- Identify the affected vehicle part using visual context (position, shape, colour, "
        "surrounding parts). You MUST commit to your best determination — do not default to "
        "'unknown' unless the part is genuinely obscured or cropped out of frame.\n"
        "- Identify the damage type.\n"
        "- Assess visible severity (minor / moderate / severe). Commit to a level — use 'unknown' "
        "only when the damage area is completely hidden.\n"
        "- Estimate the percentage of the affected vehicle part that is visibly damaged. "
        "Provide a number — use null only when the part boundary is completely invisible.\n"
        "- Provide a short factual description of the visible condition.\n\n"
        "Do not invent structural or hidden damage.\n"
        "Do not estimate repair or replacement cost.\n"
        "Do not provide insurance claim decisions.\n"
        "Do not include confidence scores or technical ML information.\n\n"
        "Return ONLY valid JSON according to the provided schema."
    )

    # Maps YOLO damage class → likely vehicle parts (used as hint in prompt)
    DAMAGE_TYPE_PART_HINTS = {
        "lamp broken":   "left_headlight, right_headlight, left_tail_light, right_tail_light",
        "glass shatter": "windshield, rear_glass, left_headlight, right_headlight",
        "tire flat":     "wheel, tire",
        "dent":          "front_bumper, rear_bumper, hood, front_left_fender, front_right_fender, "
                         "rear_left_fender, rear_right_fender, front_left_door, front_right_door, "
                         "rear_left_door, rear_right_door, roof, trunk",
        "crack":         "windshield, rear_glass, front_bumper, rear_bumper, hood",
        "scratch":       "front_bumper, rear_bumper, front_left_door, front_right_door, "
                         "rear_left_door, rear_right_door, front_left_fender, front_right_fender",
    }

    def _build_damage_prompt(self, yolo_detections: list) -> str:
        """Build the user-turn prompt that describes the YOLO detections and the required schema."""
        VALID_PARTS_LIST = ", ".join(sorted(self.VALID_PARTS))

        if yolo_detections:
            detection_lines = []
            for i, d in enumerate(yolo_detections, 1):
                line = f"  [{i}] damage_type={d['damage_type']}"
                bb = d.get("bounding_box", {})
                if bb:
                    line += (
                        f" | bbox=[{bb.get('x1')}, {bb.get('y1')},"
                        f" {bb.get('x2')}, {bb.get('y2')}]"
                    )
                area = d.get("mask_area_px")
                img_w = d.get("image_width")
                img_h = d.get("image_height")
                if area and img_w and img_h:
                    img_area = img_w * img_h
                    pct = round(area / img_area * 100, 1) if img_area else None
                    line += f" | mask_area={area}px² ({pct}% of image)"
                # Add part hint for this damage type
                hint = self.DAMAGE_TYPE_PART_HINTS.get(d["damage_type"])
                if hint:
                    line += f" | likely_parts=[{hint}]"
                detection_lines.append(line)
            detections_block = (
                "YOLO detections (damage_type, bounding box in pixels, approximate mask area, "
                "likely_parts hint for vehicle_part selection):\n"
                + "\n".join(detection_lines)
            )
            task_instruction = (
                "For EACH detection listed above, return one JSON object inside the 'damages' array.\n"
                "Use the bounding box coordinates and likely_parts hint to identify the vehicle_part "
                "from the image. The bbox tells you WHERE on the image the damage is located — use "
                "that spatial context together with what you can see in the image to determine the part."
            )
        else:
            detections_block = (
                "YOLO detections: none — the segmentation model found no damage regions at its confidence threshold.\n"
                "However, inspect the image yourself and identify any visible vehicle damage."
            )
            task_instruction = (
                "Inspect the image carefully. If you can see any visible vehicle damage, "
                "return one JSON object per damage region. "
                "If the vehicle has no visible damage, return an empty damages array."
            )

        return f"""{detections_block}

{task_instruction}

Each damage object must contain EXACTLY these five fields:

1. "damage_type"           – the type of damage visible. Use the YOLO damage_type when provided;
                             otherwise use your own observation from the image.

2. "vehicle_part"          – the specific part of the vehicle that is damaged.
                             Choose from: {VALID_PARTS_LIST}

                             IMPORTANT: You MUST make your best determination from visual evidence
                             in the image. Use the bbox location and likely_parts hint to guide you.
                             Examples:
                               - damage in top-left of image + lamp broken → likely left_headlight
                               - damage in bottom-center + dent → likely front_bumper or rear_bumper
                               - large glass crack in center → windshield
                             Use "unknown" ONLY if the damaged area is genuinely not visible
                             (e.g. partially cropped, fully obscured, or the image is too blurry
                             to identify the part at all).

3. "severity"              – visible damage severity: "minor", "moderate", "severe", or "unknown".
                             You MUST commit to a severity level based on visual evidence:
                               - minor:    superficial scratch/scuff, tiny crack, minor dent
                               - moderate: visible deformation, cracked component, broken lamp
                               - severe:   significant structural deformation, shattered glass,
                                           crushed panel, multiple overlapping damage
                             Use "unknown" only if the damage area is completely obscured.

4. "affected_area_percent" – integer 0–100: your best estimate of what percentage of that specific
                             vehicle PART (not the whole image) is visibly damaged.
                             You MUST provide a number based on what is visible:
                               - A small chip/scratch on a door: 5–10
                               - One broken headlight unit: 60–80
                               - Fully shattered windshield: 85–100
                               - Dent covering half a bumper: 40–60
                             Return null ONLY if the part boundary is completely invisible
                             and you truly cannot estimate even a rough percentage.

5. "visible_condition"     – one short factual sentence describing what is physically visible.
                             Describe what you actually see. Do NOT speculate about hidden damage.

Return ONLY valid JSON — no markdown, no prose, no explanations:
{{
  "damages": [
    {{
      "damage_type": "lamp broken",
      "vehicle_part": "left_headlight",
      "severity": "moderate",
      "affected_area_percent": 70,
      "visible_condition": "Front left headlight unit is visibly cracked and broken."
    }}
  ]
}}

STRICT RULES:
- Do NOT include vehicle make, model, year, price, cost, repair estimate, or insurance decision.
- Do NOT include confidence scores, YOLO class IDs, bounding boxes, or mask data in the output.
- If no visible damage exists, return: {{"damages": []}}
"""

    def _validate_damage_item(self, item: dict) -> dict:
        """
        Sanitise and validate a single damage object returned by the LLM.
        Fills in defaults for missing/invalid fields so the frontend always
        receives a well-formed object.
        """
        allowed_keys = {
            "damage_type", "vehicle_part", "severity",
            "affected_area_percent", "visible_condition",
        }
        # Strip disallowed keys
        clean = {k: v for k, v in item.items() if k in allowed_keys}

        # damage_type: must be a non-empty string
        if not isinstance(clean.get("damage_type"), str) or not clean["damage_type"].strip():
            clean["damage_type"] = "unknown"
        else:
            clean["damage_type"] = clean["damage_type"].strip().lower()

        # vehicle_part: must be in the allowed set
        vp = clean.get("vehicle_part", "")
        if not isinstance(vp, str) or vp.strip().lower() not in self.VALID_PARTS:
            clean["vehicle_part"] = "unknown"
        else:
            clean["vehicle_part"] = vp.strip().lower()

        # severity: must be one of the allowed values
        sev = clean.get("severity", "")
        if not isinstance(sev, str) or sev.strip().lower() not in self.VALID_SEVERITY:
            clean["severity"] = "unknown"
        else:
            clean["severity"] = sev.strip().lower()

        # affected_area_percent: integer 0–100 or null
        aap = clean.get("affected_area_percent")
        if aap is None:
            clean["affected_area_percent"] = None
        else:
            try:
                aap_int = int(round(float(aap)))
                clean["affected_area_percent"] = max(0, min(100, aap_int))
            except (TypeError, ValueError):
                clean["affected_area_percent"] = None

        # visible_condition: string or null
        vc = clean.get("visible_condition")
        if not isinstance(vc, str) or not vc.strip():
            clean["visible_condition"] = None
        else:
            clean["visible_condition"] = vc.strip()

        return clean

    def analyze_damage_with_vision(
        self,
        image_path: str,
        yolo_detections: list,
    ) -> dict:
        """
        Stage 2 of the hybrid pipeline.

        Sends the original accident image + YOLO detection context to OpenAI Vision
        (gpt-4o with high-detail image) and requests a structured JSON damage
        assessment per the motor-insurance schema.

        Called even when YOLO finds nothing — the LLM does a final visual check.

        Returns:
            { "damages": [ { damage_type, vehicle_part, severity,
                             affected_area_percent, visible_condition }, ... ] }
        """
        if not self.client:
            log_stream("⚠️ [DAMAGE VISION] OpenAI client not initialised — skipping Vision stage")
            return {"damages": []}

        if not os.path.exists(image_path):
            log_stream(f"⚠️ [DAMAGE VISION] Image not found: {image_path}")
            return {"damages": []}

        n = len(yolo_detections)
        log_stream(
            f"🔬 [DAMAGE VISION] Sending image + {n} YOLO detection(s) to OpenAI Vision…"
        )

        # Encode image as base64 data-URL
        with open(image_path, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("utf-8")
        ext = os.path.splitext(image_path)[1].lower()
        mime = {".png": "image/png", ".webp": "image/webp"}.get(ext, "image/jpeg")
        image_data_url = f"data:{mime};base64,{b64}"

        user_prompt = self._build_damage_prompt(yolo_detections)

        try:
            start_t = time.time()
            response = self.client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {
                        "role": "system",
                        "content": self.DAMAGE_SYSTEM_PROMPT,
                    },
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "image_url",
                                "image_url": {"url": image_data_url, "detail": "high"},
                            },
                            {"type": "text", "text": user_prompt},
                        ],
                    },
                ],
                response_format={"type": "json_object"},
                temperature=0.1,
                max_tokens=2048,
            )
            elapsed = time.time() - start_t
            log_stream(f"✅ [DAMAGE VISION] OpenAI Vision responded in {elapsed:.2f}s")

            raw = response.choices[0].message.content
            log_stream(f"📋 [DAMAGE VISION] Raw LLM response: {raw[:300]}{'...' if len(raw) > 300 else ''}")

            try:
                result = json.loads(raw)
            except json.JSONDecodeError as parse_err:
                log_stream(f"❌ [DAMAGE VISION] JSON parse error: {parse_err}. Returning empty damages.")
                return {"damages": []}

            raw_damages = result.get("damages")
            if not isinstance(raw_damages, list):
                log_stream("⚠️ [DAMAGE VISION] 'damages' key missing or not a list — returning empty.")
                return {"damages": []}

            # Validate and sanitise every item
            validated = [self._validate_damage_item(item) for item in raw_damages if isinstance(item, dict)]

            log_stream(f"✅ [DAMAGE VISION] Validated damage items: {len(validated)}")
            for i, item in enumerate(validated, 1):
                log_stream(
                    f"   [{i}] part={item['vehicle_part']} | type={item['damage_type']} "
                    f"| severity={item['severity']} | area={item['affected_area_percent']}%"
                )

            return {"damages": validated}

        except Exception as e:
            log_stream(f"❌ [DAMAGE VISION] OpenAI Vision error: {e}")
            return {"damages": []}


openai_vision_engine = OpenAiVisionEngine()
