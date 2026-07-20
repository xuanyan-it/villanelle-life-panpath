"""
泛病理图像分割 Worker (Pathology Image Segmentation Worker)

Protocol: JSON-over-stdin/stdout, one message per line.

Input:
  {"id":"1","cmd":"predict","imagePath":"/path/to/image.png","outputDir":"/path/to/output/"}

Output (success):
  {"id":"1","ok":true,"maskPath":"/path/to/output/mask.png","overlayPath":"/path/to/output/overlay.png","metadata":{"cellCount":1234,"areaPercent":0.45}}

Output (error):
  {"id":"1","ok":false,"error":"model not loaded"}

Startup:
  {"type":"ready","ok":true}
"""

import json
import sys
import os


def main():
    # Signal readiness
    print(json.dumps({"type": "ready", "ok": True}), flush=True)

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue

        try:
            request = json.loads(line)
        except json.JSONDecodeError as e:
            print(json.dumps({"id": "", "ok": False, "error": f"invalid json: {e}"}), flush=True)
            continue

        req_id = request.get("id", "")
        cmd = request.get("cmd", "")

        if cmd == "predict":
            image_path = request.get("imagePath", "")
            output_dir = request.get("outputDir", "")

            if not image_path or not os.path.exists(image_path):
                print(json.dumps({
                    "id": req_id, "ok": False,
                    "error": f"image not found: {image_path}"
                }), flush=True)
                continue

            # Ensure output directory exists
            os.makedirs(output_dir, exist_ok=True)

            mask_path = os.path.join(output_dir, "mask.png")
            overlay_path = os.path.join(output_dir, "overlay.png")

            # TODO: Replace with actual model inference
            # For MVP stub, create a simple placeholder (1x1 transparent PNG)
            _create_placeholder_png(mask_path)
            _create_placeholder_png(overlay_path)

            print(json.dumps({
                "id": req_id,
                "ok": True,
                "maskPath": mask_path,
                "overlayPath": overlay_path,
                "metadata": {
                    "cellCount": 0,
                    "areaPercent": 0.0,
                    "note": "MVP stub - replace with real model inference"
                }
            }), flush=True)
        else:
            print(json.dumps({
                "id": req_id, "ok": False,
                "error": f"unknown command: {cmd}"
            }), flush=True)


def _create_placeholder_png(path: str):
    """Create a minimal 1x1 transparent PNG as placeholder."""
    # Minimal valid PNG: 1x1 transparent pixel
    png_data = bytes([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,  # PNG signature
        0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,  # IHDR chunk
        0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
        0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,  # IDAT chunk
        0x54, 0x78, 0x9C, 0x62, 0x00, 0x00, 0x00, 0x02,
        0x00, 0x01, 0xE5, 0x27, 0xDE, 0xFC, 0x00, 0x00,
        0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42,  # IEND chunk
        0x60, 0x82
    ])
    with open(path, "wb") as f:
        f.write(png_data)


if __name__ == "__main__":
    main()
