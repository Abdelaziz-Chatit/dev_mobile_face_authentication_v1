# Face Anti-Spoofing Mobile

This app is the second element of the login system after NFC card
identification: users verify their identity through face authentication.

A minimal Expo / React Native client and self-contained copy of the FastAPI
backend. The phone captures images; face detection, liveness inference,
recognition, and score fusion run in the backend in this project.

## Run

1. Install the backend requirements and start the backend from this project:

   ```powershell
   cd D:\face-antispoofing-mobile\backend
   python -m pip install -r requirements.txt
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8001
   ```

   The ONNX liveness model is included at `backend\ml_models\depth_liveness_model.onnx`.
   InsightFace downloads its face-recognition model on first startup.

2. Set `EXPO_PUBLIC_API_URL` in a `.env` file in the project root:
   - Android emulator: `http://10.0.2.2:8001` (the default)
   - Physical phone: `http://<computer-LAN-IP>:8001`
   - iOS simulator: `http://localhost:8001`

   For a physical phone, connect both devices to the same network and allow the
   backend through the computer's firewall. The app uses plain HTTP for local
   development; use HTTPS for deployment.
   If live tracking cannot connect, open `http://<computer-LAN-IP>:8001/health`
   on the phone and confirm it returns `{"status":"ok"}`. Update
   `EXPO_PUBLIC_API_URL` if the computer's LAN IP changed, then restart Expo so
   the app picks up the new address.

3. Install dependencies and start Expo:

   ```powershell
   npm install
   npx expo start
   ```

   Open the app in Expo Go on a phone or run it in an emulator. A native build
   prompts for camera access and (on iOS) local-network access; the app does not
   request microphone permission.

## Workflow

- Live tracking sends frames to `POST /track` and draws a box/triangle over the
  detected face. It yields the camera to authentication and enrollment, then
  resumes afterward; an in-flight tracking request never blocks those actions.
- **Authenticate** sends one JPEG frame as base64 to `POST /authenticate`.
- **Enroll** captures five frames 250 ms apart and sends them to `POST /enroll`.
- The bundled backend handles face detection/embeddings, depth-based liveness,
  identity matching, and the final fused grant/retry/deny decision.
- Enrollment rejects an ID that is already registered and rejects faces matching
  an existing identity at the configured identity threshold. Frames without a
  valid detected face are rejected.

Captured frames are sent to the configured backend. Enrollment stores face
embeddings in that backend's database.

## Backend tests

From `backend`, run:

```powershell
python -m unittest discover -s tests
```

## Clear database records

From `backend`, run either:

```powershell
python -m scripts.clear_database
python scripts\clear_database.py
```

The script reports the configured database and record counts, then requires
typing `CLEAR` before deleting enrollments and authentication logs. It keeps
the mobile database file and schema. Stop the backend before clearing. For a
deliberate non-interactive clear, pass `--yes`.
