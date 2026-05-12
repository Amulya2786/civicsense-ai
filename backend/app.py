"""
Flask Test Frontend for Civic Issue Reporting System.
Tests the YOLO model pipeline and Supabase integration.

Models:
  1. best.pt                   → Streetlight Detector
  2. pothole_garbage_model_1.pt → Pothole / Garbage Detector

Run:
    cd backend
    pip install flask ultralytics pillow numpy
    python app.py

Then open http://localhost:5015
"""

import os
import uuid
import tempfile
from flask import Flask, render_template, request, jsonify

# ── Paths ─────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "model")

YOLO_STREETLIGHT_PATH = os.path.join(MODEL_DIR, "best.pt")
YOLO_POTHOLE_GARBAGE_PATH = os.path.join(MODEL_DIR, "pothole_garbage_model_1.pt")

# ── Constants ─────────────────────────────────────────────────────────
# Class mapping for pothole_garbage_model_1.pt
POTHOLE_GARBAGE_CLASSES = {0: "Pothole", 1: "Garbage"}
CONFIDENCE_THRESHOLD = 0.75

# ── Flask App ─────────────────────────────────────────────────────────
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # 16 MB max upload

# ── Lazy-loaded models ────────────────────────────────────────────────
_yolo_streetlight = None
_yolo_pothole_garbage = None


def load_streetlight_model():
    """Load the YOLO model for streetlight detection (best.pt)."""
    global _yolo_streetlight
    if _yolo_streetlight is None:
        print(f"[MODEL] Loading YOLO (best.pt) from: {YOLO_STREETLIGHT_PATH}")
        from ultralytics import YOLO
        _yolo_streetlight = YOLO(YOLO_STREETLIGHT_PATH)
        print("[MODEL] YOLO (best.pt) loaded successfully.")
    return _yolo_streetlight


def load_pothole_garbage_model():
    """Load the YOLO model for pothole/garbage detection."""
    global _yolo_pothole_garbage
    if _yolo_pothole_garbage is None:
        print(f"[MODEL] Loading YOLO (pothole_garbage_model_1.pt) from: {YOLO_POTHOLE_GARBAGE_PATH}")
        from ultralytics import YOLO
        _yolo_pothole_garbage = YOLO(YOLO_POTHOLE_GARBAGE_PATH)
        print("[MODEL] YOLO (pothole_garbage_model_1.pt) loaded successfully.")
    return _yolo_pothole_garbage


def predict_streetlight(image_path: str) -> dict:
    """
    Run the streetlight YOLO model on an image.
    Returns: {"detected": bool, "detections": list, "confidence": float}
    """
    model = load_streetlight_model()
    results = model(image_path, verbose=False)

    detections = []
    max_confidence = 0.0

    for result in results:
        if result.boxes is not None and len(result.boxes) > 0:
            for box in result.boxes:
                conf = float(box.conf[0])
                cls_id = int(box.cls[0])
                cls_name = result.names.get(cls_id, f"class_{cls_id}")
                coords = box.xyxy[0].tolist()

                detections.append({
                    "class": cls_name,
                    "confidence": round(conf, 4),
                    "bbox": [round(c, 2) for c in coords],
                })
                if conf > max_confidence:
                    max_confidence = conf

    return {
        "detected": len(detections) > 0,
        "detections": detections,
        "confidence": round(max_confidence, 4),
    }


def predict_pothole_garbage(image_path: str) -> dict:
    """
    Run the pothole/garbage YOLO model on an image.
    Class 0 = Pothole, Class 1 = Garbage.
    Returns: {"detected": bool, "detections": list, "confidence": float,
              "category": str (top detection class), "max_confidence": float}
    """
    model = load_pothole_garbage_model()
    results = model(image_path, verbose=False)

    detections = []
    max_confidence = 0.0
    top_class = "Unknown"

    for result in results:
        if result.boxes is not None and len(result.boxes) > 0:
            for box in result.boxes:
                conf = float(box.conf[0])
                cls_id = int(box.cls[0])
                cls_name = POTHOLE_GARBAGE_CLASSES.get(cls_id, f"class_{cls_id}")
                coords = box.xyxy[0].tolist()

                detections.append({
                    "class": cls_name,
                    "confidence": round(conf, 4),
                    "bbox": [round(c, 2) for c in coords],
                })
                if conf > max_confidence:
                    max_confidence = conf
                    top_class = cls_name

    return {
        "detected": len(detections) > 0,
        "detections": detections,
        "confidence": round(max_confidence, 4),
        "category": top_class,
    }


def run_pipeline(image_path: str) -> dict:
    """
    Full detection pipeline:
    1. Run streetlight YOLO model FIRST (best.pt)
    2. If streetlight detected → done
    3. Otherwise → run pothole/garbage YOLO model (pothole_garbage_model_1.pt)
    4. If confident detection → use that
    5. If nothing → Unknown
    """
    pipeline_log = []

    # ── Step 1: Streetlight Model (best.pt) ───────────────────────────
    pipeline_log.append("Step 1: Running YOLO model (Streetlight detector — best.pt)...")
    streetlight_result = predict_streetlight(image_path)
    pipeline_log.append(
        f"  Streetlight Result: detected={streetlight_result['detected']}, "
        f"detections={len(streetlight_result['detections'])}"
    )

    if streetlight_result["detected"]:
        pipeline_log.append(
            f"  ✅ Detected streetlight(s)! "
            f"Confidence: {streetlight_result['confidence']}. Done!"
        )
        return {
            "final_category": "Streetlight",
            "final_confidence": streetlight_result["confidence"],
            "decided_by": "YOLO Streetlight Model (best.pt)",
            "streetlight_result": streetlight_result,
            "pothole_garbage_result": None,
            "pipeline_log": pipeline_log,
        }

    # ── Step 2: Pothole/Garbage Model (pothole_garbage_model_1.pt) ────
    pipeline_log.append(
        "  ⚠️ No streetlight detected. "
        "Running Pothole/Garbage model (pothole_garbage_model_1.pt)..."
    )

    pg_result = predict_pothole_garbage(image_path)
    pipeline_log.append(
        f"  Pothole/Garbage Result: detected={pg_result['detected']}, "
        f"category={pg_result['category']}, confidence={pg_result['confidence']}"
    )

    if pg_result["detected"] and pg_result["confidence"] >= CONFIDENCE_THRESHOLD:
        pipeline_log.append(
            f"  ✅ Detected {pg_result['category']}! "
            f"Confidence: {pg_result['confidence']}. Done!"
        )
        return {
            "final_category": pg_result["category"],
            "final_confidence": pg_result["confidence"],
            "decided_by": "YOLO Pothole/Garbage Model (pothole_garbage_model_1.pt)",
            "streetlight_result": streetlight_result,
            "pothole_garbage_result": pg_result,
            "pipeline_log": pipeline_log,
        }

    # ── Step 3: Nothing matched confidently ───────────────────────────
    pipeline_log.append(
        f"  ❌ Not confident enough (category={pg_result['category']} @ "
        f"{pg_result['confidence']}). Marking as Unknown."
    )
    return {
        "final_category": "Unknown",
        "final_confidence": 0.0,
        "decided_by": "None (both models uncertain)",
        "streetlight_result": streetlight_result,
        "pothole_garbage_result": pg_result,
        "pipeline_log": pipeline_log,
    }


# ══════════════════════════════════════════════════════════════════════
# FLASK ROUTES
# ══════════════════════════════════════════════════════════════════════

@app.route("/")
def index():
    """Serve the test HTML page."""
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    """
    Receive an image, run the full model pipeline, return results.
    Expects multipart form with: image file, location, latitude, longitude.
    """
    if "image" not in request.files:
        return jsonify({"error": "No image file provided"}), 400

    image_file = request.files["image"]
    if image_file.filename == "":
        return jsonify({"error": "No image selected"}), 400

    location = request.form.get("location", "Unknown")
    latitude = request.form.get("latitude", "0.0")
    longitude = request.form.get("longitude", "0.0")

    # Save uploaded image to a temp file
    ext = os.path.splitext(image_file.filename or "upload.jpg")[1] or ".jpg"
    tmp_path = os.path.join(tempfile.gettempdir(), f"{uuid.uuid4().hex}{ext}")
    image_file.save(tmp_path)

    try:
        # Run the full pipeline
        result = run_pipeline(tmp_path)

        # Add the input metadata to the response
        result["input"] = {
            "filename": image_file.filename,
            "location": location,
            "latitude": latitude,
            "longitude": longitude,
        }

        return jsonify(result)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        # Clean up temp file
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


@app.route("/health")
def health():
    """Quick check that both model files exist."""
    return jsonify({
        "status": "ok",
        "streetlight_model_exists": os.path.exists(YOLO_STREETLIGHT_PATH),
        "pothole_garbage_model_exists": os.path.exists(YOLO_POTHOLE_GARBAGE_PATH),
        "streetlight_model_path": YOLO_STREETLIGHT_PATH,
        "pothole_garbage_model_path": YOLO_POTHOLE_GARBAGE_PATH,
    })


# ══════════════════════════════════════════════════════════════════════
# REPORT ISSUE — Upload image + AI detect + Store in Supabase
# ══════════════════════════════════════════════════════════════════════

@app.route("/report-issue")
def report_issue_page():
    """Serve the Report Issue page."""
    return render_template("report_issue.html")


@app.route("/report", methods=["POST"])
def report_issue():
    """
    Full flow:
    1. Receive image + user_id + location + metadata
    2. Run AI pipeline (streetlight → pothole/garbage)
    3. Upload image to Supabase Storage (civic_issue bucket)
    4. Create issue record in issues table
    5. Return all results
    """
    if "image" not in request.files:
        return jsonify({"error": "No image file provided"}), 400

    image_file = request.files["image"]
    if image_file.filename == "":
        return jsonify({"error": "No image selected"}), 400

    user_id = request.form.get("user_id", "").strip()
    location = request.form.get("location", "").strip()
    latitude = request.form.get("latitude", "0")
    longitude = request.form.get("longitude", "0")
    description = request.form.get("description", "").strip()

    if not user_id:
        return jsonify({"error": "User ID is required"}), 400
    if not location:
        return jsonify({"error": "Location is required"}), 400

    # Save to temp
    ext = os.path.splitext(image_file.filename or "upload.jpg")[1] or ".jpg"
    tmp_path = os.path.join(tempfile.gettempdir(), f"{uuid.uuid4().hex}{ext}")
    image_file.save(tmp_path)

    try:
        # 1. Run AI pipeline
        pipeline_result = run_pipeline(tmp_path)

        # 2. Upload image to Supabase Storage (civic_issue bucket)
        storage_result = db.upload_image_to_storage(tmp_path)
        image_url = ""
        if storage_result.get("success"):
            image_url = storage_result.get("public_url", "")

        # 3. Create issue in DB
        issue_result = db.create_issue(
            user_id=user_id,
            location=location,
            latitude=float(latitude),
            longitude=float(longitude),
            category=pipeline_result["final_category"],
            confidence=pipeline_result["final_confidence"],
            image_url=image_url,
            description=description,
        )

        return jsonify({
            "final_category": pipeline_result["final_category"],
            "final_confidence": pipeline_result["final_confidence"],
            "decided_by": pipeline_result["decided_by"],
            "pipeline_log": pipeline_result["pipeline_log"],
            "image_url": image_url,
            "storage": storage_result,
            "issue": issue_result.get("issue") if issue_result.get("success") else None,
            "issue_error": issue_result.get("error") if not issue_result.get("success") else None,
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


# ══════════════════════════════════════════════════════════════════════
# DATABASE ROUTES (powered by database_connect.py)
# ══════════════════════════════════════════════════════════════════════
from database_connect import db


# ── Connection Test ───────────────────────────────────────────────────
@app.route("/db/test", methods=["GET"])
def db_test():
    return jsonify(db.test_connection())


# ── Auth ──────────────────────────────────────────────────────────────
@app.route("/db/auth/signup", methods=["POST"])
def db_auth_signup():
    data = request.json or {}
    return jsonify(db.sign_up(
        email=data.get("email", ""),
        password=data.get("password", ""),
        full_name=data.get("full_name", ""),
    ))


@app.route("/db/auth/signin", methods=["POST"])
def db_auth_signin():
    data = request.json or {}
    return jsonify(db.sign_in(
        email=data.get("email", ""),
        password=data.get("password", ""),
    ))


@app.route("/db/auth/users", methods=["GET"])
def db_auth_list_users():
    return jsonify(db.list_all_auth_users())


@app.route("/db/auth/users/<user_id>", methods=["DELETE"])
def db_auth_delete_user(user_id):
    return jsonify(db.delete_auth_user(user_id))


# ── Profiles ──────────────────────────────────────────────────────────
@app.route("/db/profiles", methods=["GET"])
def db_profiles_all():
    return jsonify(db.get_all_profiles())


@app.route("/db/profiles/<user_id>", methods=["GET"])
def db_profile_get(user_id):
    return jsonify(db.get_profile(user_id))


@app.route("/db/profiles/<user_id>", methods=["PUT"])
def db_profile_update(user_id):
    data = request.json or {}
    return jsonify(db.update_profile(user_id, data))


@app.route("/db/admins", methods=["GET"])
def db_admins_list():
    return jsonify(db.get_all_admins())


@app.route("/db/admins/promote", methods=["POST"])
def db_admin_promote():
    data = request.json or {}
    return jsonify(db.promote_to_admin(data.get("email", "")))


@app.route("/db/admins/demote", methods=["POST"])
def db_admin_demote():
    data = request.json or {}
    return jsonify(db.demote_to_user(data.get("email", "")))


# ── Issues ────────────────────────────────────────────────────────────
@app.route("/db/issues", methods=["GET"])
def db_issues_all():
    status = request.args.get("status")
    category = request.args.get("category")
    return jsonify(db.get_all_issues(status=status, category=category))


@app.route("/db/issues/stats", methods=["GET"])
def db_issues_stats():
    return jsonify(db.get_issue_stats())


@app.route("/db/issues/create", methods=["POST"])
def db_issue_create():
    data = request.json or {}
    return jsonify(db.create_issue(
        user_id=data.get("user_id", ""),
        location=data.get("location", ""),
        latitude=float(data.get("latitude", 0)),
        longitude=float(data.get("longitude", 0)),
        category=data.get("category", "Unknown"),
        confidence=float(data.get("confidence", 0)),
        image_url=data.get("image_url", ""),
        description=data.get("description", ""),
    ))


@app.route("/db/issues/<issue_id>", methods=["GET"])
def db_issue_get(issue_id):
    return jsonify(db.get_issue(issue_id))


@app.route("/db/issues/user/<user_id>", methods=["GET"])
def db_issues_by_user(user_id):
    return jsonify(db.get_user_issues(user_id))


@app.route("/db/issues/<issue_id>/status", methods=["PATCH"])
def db_issue_update_status(issue_id):
    data = request.json or {}
    return jsonify(db.update_issue_status(
        issue_id=issue_id,
        new_status=data.get("status", ""),
        admin_remarks=data.get("admin_remarks", ""),
    ))


@app.route("/db/issues/<issue_id>/details", methods=["PUT"])
def db_issue_update_details(issue_id):
    data = request.json or {}
    return jsonify(db.update_issue_details(issue_id, data))


@app.route("/db/issues/<issue_id>", methods=["DELETE"])
def db_issue_delete(issue_id):
    return jsonify(db.delete_issue(issue_id))


@app.route("/db/issues/<issue_id>/full", methods=["GET"])
def db_issue_full(issue_id):
    return jsonify(db.get_full_issue_details(issue_id))


# ── Issue Images ──────────────────────────────────────────────────────
@app.route("/db/issue-images/<issue_id>", methods=["GET"])
def db_issue_images_get(issue_id):
    return jsonify(db.get_issue_images(issue_id))


@app.route("/db/issue-images", methods=["POST"])
def db_issue_image_add():
    data = request.json or {}
    return jsonify(db.add_issue_image(
        issue_id=data.get("issue_id", ""),
        image_url=data.get("image_url", ""),
        caption=data.get("caption", ""),
    ))


@app.route("/db/issue-images/<image_id>", methods=["DELETE"])
def db_issue_image_delete(image_id):
    return jsonify(db.delete_issue_image(image_id))


# ── Status History ────────────────────────────────────────────────────
@app.route("/db/status-history/<issue_id>", methods=["GET"])
def db_status_history(issue_id):
    return jsonify(db.get_issue_history(issue_id))


@app.route("/db/status-history", methods=["GET"])
def db_status_history_all():
    return jsonify(db.get_all_status_history())


# ── Storage ───────────────────────────────────────────────────────────
@app.route("/db/storage/files", methods=["GET"])
def db_storage_list():
    folder = request.args.get("folder", "uploads")
    return jsonify(db.list_storage_files(folder))


@app.route("/db/storage/upload", methods=["POST"])
def db_storage_upload():
    if "image" not in request.files:
        return jsonify({"success": False, "error": "No image file provided"}), 400
    image_file = request.files["image"]
    ext = os.path.splitext(image_file.filename or "upload.jpg")[1] or ".jpg"
    tmp_path = os.path.join(tempfile.gettempdir(), f"{uuid.uuid4().hex}{ext}")
    image_file.save(tmp_path)
    try:
        result = db.upload_image_to_storage(tmp_path)
        return jsonify(result)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


@app.route("/db/storage/delete", methods=["POST"])
def db_storage_delete():
    data = request.json or {}
    return jsonify(db.delete_storage_file(data.get("storage_path", "")))


# ── Combined / Dashboard ─────────────────────────────────────────────
@app.route("/db/dashboard/<user_id>", methods=["GET"])
def db_user_dashboard(user_id):
    return jsonify(db.get_user_dashboard(user_id))


if __name__ == "__main__":
    print("=" * 60)
    print("  Civic Issue Test Frontend  (YOLO only)")
    print("=" * 60)
    print(f"  Streetlight     : {os.path.exists(YOLO_STREETLIGHT_PATH)}  best.pt")
    print(f"  Pothole/Garbage : {os.path.exists(YOLO_POTHOLE_GARBAGE_PATH)}  pothole_garbage_model_1.pt")
    print("=" * 60)
    print("  Open http://localhost:5015")
    print("=" * 60)
    app.run(debug=True, port=5015)
