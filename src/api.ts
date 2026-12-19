import { File } from 'expo-file-system';

export type CapturedImage = {
  uri: string;
  base64?: string;
};

export type AuthenticationResult = {
  status: string;
  decision: string;
  identity_score: number;
  liveness_score: number;
  matched_user_id?: string | null;
  matched_user?: string | null;
  message: string;
};

export type TrackingResult = {
  face_count: number;
  bbox_norm: number[] | null;
  bboxes_norm: number[][];
  bbox: number[] | null;
  raw_width: number;
  raw_height: number;
};

type EnrollmentResult = {
  user_id: string;
  message: string;
  embedding_size: number;
};

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8001'
).replace(/\/+$/, '');

async function requestJson<T>(path: string, options: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  const body = await response.text();

  if (!response.ok) {
    let message = `Backend request failed (${response.status}).`;
    try {
      const payload: { detail?: unknown } = JSON.parse(body);
      if (typeof payload.detail === 'string') message = payload.detail;
    } catch {
      if (body) message = body;
    }
    throw new Error(message);
  }

  try {
    return JSON.parse(body) as T;
  } catch {
    throw new Error('The backend returned an invalid response.');
  }
}

function appendImage(formData: FormData, field: string, image: CapturedImage, index: number) {
  const file = new File(image.uri);
  formData.append(field, file, `camera-frame-${index + 1}.jpg`);
}

export function trackFace(image: CapturedImage, signal?: AbortSignal): Promise<TrackingResult> {
  const formData = new FormData();
  appendImage(formData, 'image', image, 0);
  return requestJson('/track', { method: 'POST', body: formData, signal });
}

export function authenticateIdentity(
  image: CapturedImage,
  targetUserId: string,
): Promise<AuthenticationResult> {
  if (!image.base64) {
    throw new Error('The captured image is missing its authentication data.');
  }

  return requestJson('/authenticate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_base64: `data:image/jpeg;base64,${image.base64}`,
      ...(targetUserId ? { target_user_id: targetUserId } : {}),
    }),
  });
}

export function enrollIdentity(
  userId: string,
  name: string,
  images: CapturedImage[],
): Promise<EnrollmentResult> {
  const formData = new FormData();
  formData.append('user_id', userId);
  formData.append('name', name);
  images.forEach((image, index) => appendImage(formData, 'images', image, index));
  return requestJson('/enroll', { method: 'POST', body: formData });
}
