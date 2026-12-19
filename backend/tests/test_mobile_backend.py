import asyncio
import base64
import json
import unittest
from unittest.mock import patch

import numpy as np
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.api import authenticate as authenticate_api
from app.api.authenticate import AuthenticateRequest
from app.db.models import AuthLog, Base, Enrollment
from app.pipeline import pipeline
from app.pipeline.pipeline import EnrollmentConflictError, EnrollmentValidationError
from scripts.clear_database import clear_records


class MobileBackendTests(unittest.TestCase):
    def create_test_session_factory(self):
        test_engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(bind=test_engine)
        self.addCleanup(test_engine.dispose)
        return sessionmaker(bind=test_engine, autoflush=False, autocommit=False)

    def test_target_authentication_compares_id_and_keeps_display_name(self):
        auth_result = {
            "status": "authorized",
            "decision": "GRANTED",
            "identity_score": 0.9,
            "liveness_score": 0.9,
            "identity_ok": True,
            "liveness_ok": True,
            "matched_user_id": "user-123",
            "matched_user": "Alice",
            "message": "Access granted.",
        }
        request = AuthenticateRequest(
            image_base64=base64.b64encode(b"frame").decode("ascii"),
            target_user_id="USER-123",
        )

        with patch.object(authenticate_api, "run_authentication", return_value=auth_result):
            response = asyncio.run(authenticate_api.authenticate(request))

        self.assertEqual(response.decision, "GRANTED")
        self.assertEqual(response.matched_user_id, "user-123")
        self.assertEqual(response.matched_user, "Alice")

    def test_tracking_returns_no_box_when_no_face_is_detected(self):
        with patch.object(pipeline, "detect_faces", return_value=[]):
            response = pipeline.run_tracking(b"not-an-image")

        self.assertEqual(response["face_count"], 0)
        self.assertIsNone(response["bbox"])
        self.assertEqual(response["bboxes"], [])

    def test_clear_records_removes_enrollments_and_logs(self):
        test_engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(bind=test_engine)
        test_session = sessionmaker(bind=test_engine)()
        try:
            test_session.add(Enrollment(user_id="user-123", name="Alice", embedding="[]"))
            test_session.add(
                AuthLog(
                    user_id="user-123",
                    decision="GRANTED",
                    score_identity=0.9,
                    score_liveness=0.9,
                    threshold_identity=0.5,
                    threshold_liveness=0.5,
                    status="authorized",
                )
            )
            test_session.commit()

            deleted_enrollments, deleted_logs = clear_records(test_session)

            self.assertEqual((deleted_enrollments, deleted_logs), (1, 1))
            self.assertEqual(test_session.query(Enrollment).count(), 0)
            self.assertEqual(test_session.query(AuthLog).count(), 0)
        finally:
            test_session.close()
            test_engine.dispose()

    def test_enrollment_rejects_an_existing_user_id_without_merging(self):
        make_session = self.create_test_session_factory()
        session = make_session()
        session.add(Enrollment(user_id="user-123", name="Alice", embedding="[[1.0, 0.0]]"))
        session.commit()
        session.close()

        detections = [{"embedding": np.array([0.0, 1.0], dtype=np.float32)}]
        with (
            patch.object(pipeline, "SessionLocal", make_session),
            patch.object(pipeline, "read_frame_from_bytes", return_value=np.zeros((8, 8, 3))),
            patch.object(pipeline, "detect_faces", return_value=detections),
        ):
            with self.assertRaises(EnrollmentConflictError):
                pipeline.register_identity([b"frame"], "USER-123", "Different person")

        session = make_session()
        try:
            enrollment = session.query(Enrollment).one()
            self.assertEqual(enrollment.name, "Alice")
            self.assertEqual(json.loads(enrollment.embedding), [[1.0, 0.0]])
        finally:
            session.close()

    def test_enrollment_rejects_an_embedding_matching_another_id(self):
        make_session = self.create_test_session_factory()
        session = make_session()
        session.add(Enrollment(user_id="user-123", name="Alice", embedding="[[1.0, 0.0]]"))
        session.commit()
        session.close()

        detections = [{"embedding": np.array([0.8, 0.6], dtype=np.float32)}]
        with (
            patch.object(pipeline, "SessionLocal", make_session),
            patch.object(pipeline, "read_frame_from_bytes", return_value=np.zeros((8, 8, 3))),
            patch.object(pipeline, "detect_faces", return_value=detections),
        ):
            with self.assertRaises(EnrollmentConflictError):
                pipeline.register_identity([b"frame"], "user-456", "Alice again")

        session = make_session()
        try:
            self.assertEqual(session.query(Enrollment).count(), 1)
        finally:
            session.close()

    def test_enrollment_rejects_frames_without_a_detected_face(self):
        make_session = self.create_test_session_factory()
        with (
            patch.object(pipeline, "SessionLocal", make_session),
            patch.object(pipeline, "read_frame_from_bytes", return_value=np.zeros((8, 8, 3))),
            patch.object(pipeline, "detect_faces", return_value=[]),
        ):
            with self.assertRaises(EnrollmentValidationError):
                pipeline.register_identity([b"frame"], "user-123", "Alice")

        session = make_session()
        try:
            self.assertEqual(session.query(Enrollment).count(), 0)
        finally:
            session.close()


if __name__ == "__main__":
    unittest.main()
