import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  LayoutChangeEvent,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { StatusBar } from 'expo-status-bar';
import {
  authenticateIdentity,
  enrollIdentity,
  trackFace,
  type AuthenticationResult,
  type CapturedImage,
  type TrackingResult,
} from './src/api';

type Operation = 'idle' | 'tracking' | 'authenticating' | 'enrolling';
type FaceBox = [number, number, number, number];
type FrameSize = { width: number; height: number };
type CameraSize = { width: number; height: number };
type Result =
  | { kind: 'authentication'; value: AuthenticationResult }
  | { kind: 'enrollment'; value: { user_id: string; message: string; embedding_size: number } }
  | { kind: 'tracking'; value: { face_count: number } };

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function cleanupCapture(image: CapturedImage) {
  const file = new File(image.uri);
  if (!file.exists) return;

  try {
    file.delete();
  } catch (error) {
    console.warn('Could not remove temporary camera capture.', error);
  }
}

function toFaceBox(box: number[] | null | undefined): FaceBox | null {
  if (!box || box.length !== 4 || !box.every(Number.isFinite)) return null;

  const [left, top, right, bottom] = box.map((value) => Math.max(0, Math.min(1, value)));
  if (right <= left || bottom <= top) return null;
  return [left, top, right, bottom];
}

function getDisplayedFaceBox(
  box: FaceBox,
  frameSize: FrameSize,
  cameraSize: CameraSize,
): { left: number; top: number; width: number; height: number } | null {
  if (
    frameSize.width <= 0 ||
    frameSize.height <= 0 ||
    cameraSize.width <= 0 ||
    cameraSize.height <= 0
  ) {
    return null;
  }

  const scale = Math.max(
    cameraSize.width / frameSize.width,
    cameraSize.height / frameSize.height,
  );
  const offsetX = (cameraSize.width - frameSize.width * scale) / 2;
  const offsetY = (cameraSize.height - frameSize.height * scale) / 2;
  const [left, top, right, bottom] = box;

  return {
    left: left * frameSize.width * scale + offsetX,
    top: top * frameSize.height * scale + offsetY,
    width: (right - left) * frameSize.width * scale,
    height: (bottom - top) * frameSize.height * scale,
  };
}

export default function App() {
  const cameraRef = useRef<CameraView>(null);
  const operationRef = useRef<Operation>('idle');
  const liveTrackingInFlight = useRef(false);
  const cameraCaptureInFlight = useRef<Promise<CapturedImage> | null>(null);
  const liveTrackingAbortController = useRef<AbortController | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [operation, setOperation] = useState<Operation>('idle');
  const [cameraSize, setCameraSize] = useState<CameraSize>({ width: 0, height: 0 });
  const [frameSize, setFrameSize] = useState<FrameSize>({ width: 0, height: 0 });
  const [faceBox, setFaceBox] = useState<FaceBox | null>(null);
  const [faceCount, setFaceCount] = useState(0);
  const [trackingMessage, setTrackingMessage] = useState('Waiting for camera access.');
  const [userId, setUserId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [notice, setNotice] = useState('Allow camera access to get started.');
  const [result, setResult] = useState<Result | null>(null);

  const captureImage = async (includeBase64 = false): Promise<CapturedImage> => {
    while (cameraCaptureInFlight.current) {
      await cameraCaptureInFlight.current.catch(() => undefined);
    }

    if (!cameraRef.current || !cameraReady) {
      throw new Error('Wait for the camera preview to be ready, then try again.');
    }

    const camera = cameraRef.current;
    const capture = camera.takePictureAsync({
      base64: includeBase64,
      quality: 0.8,
    }).then((picture): CapturedImage => {
      if (!picture.uri || (includeBase64 && !picture.base64)) {
        throw new Error('The camera did not return an image. Please try again.');
      }

      return { uri: picture.uri, base64: picture.base64 };
    });
    cameraCaptureInFlight.current = capture;
    try {
      return await capture;
    } finally {
      if (cameraCaptureInFlight.current === capture) cameraCaptureInFlight.current = null;
    }
  };

  const updateTracking = (tracked: TrackingResult) => {
    const normalizedBox = toFaceBox(tracked.bbox_norm ?? tracked.bboxes_norm[0]);
    if (tracked.face_count > 0 && normalizedBox) {
      setFaceBox(normalizedBox);
      setFaceCount(tracked.face_count);
      setFrameSize({ width: tracked.raw_width, height: tracked.raw_height });
      setTrackingMessage(tracked.face_count === 1 ? 'Face detected' : `${tracked.face_count} faces detected`);
    } else {
      setFaceBox(null);
      setFaceCount(0);
      setFrameSize({ width: tracked.raw_width, height: tracked.raw_height });
      setTrackingMessage('Looking for a face…');
    }
  };

  useEffect(() => {
    if (!cameraReady || !permission?.granted) return undefined;

    let active = true;
    const pollForFace = async () => {
      if (!active || operationRef.current !== 'idle' || liveTrackingInFlight.current) return;

      liveTrackingInFlight.current = true;
      let image: CapturedImage | null = null;
      try {
        image = await captureImage();
        if (!active || operationRef.current !== 'idle') return;

        const abortController = new AbortController();
        liveTrackingAbortController.current = abortController;
        const tracked = await trackFace(image, abortController.signal);
        if (active && operationRef.current === 'idle') updateTracking(tracked);
      } catch (error) {
        if (active && operationRef.current === 'idle') {
          const reason = error instanceof Error ? error.message : 'Unknown network error.';
          setTrackingMessage(`Live face tracking unavailable: ${reason}`);
          setFaceBox(null);
        }
      } finally {
        if (image) cleanupCapture(image);
        liveTrackingAbortController.current = null;
        liveTrackingInFlight.current = false;
      }
    };

    void pollForFace();
    const intervalId = setInterval(() => void pollForFace(), 1500);
    return () => {
      active = false;
      clearInterval(intervalId);
      liveTrackingAbortController.current?.abort();
    };
  }, [cameraReady, permission?.granted]);

  const runOperation = async (
    nextOperation: Exclude<Operation, 'idle'>,
    action: () => Promise<void>,
  ) => {
    if (operationRef.current !== 'idle') return;

    operationRef.current = nextOperation;
    liveTrackingAbortController.current?.abort();
    setOperation(nextOperation);
    setResult(null);
    try {
      await action();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The request could not be completed.');
    } finally {
      operationRef.current = 'idle';
      setOperation('idle');
    }
  };

  const checkFace = () =>
    runOperation('tracking', async () => {
      setNotice('Checking the camera frame…');
      const image = await captureImage();
      try {
        const tracked = await trackFace(image);
        updateTracking(tracked);
        setResult({ kind: 'tracking', value: { face_count: tracked.face_count } });
        setNotice('Face check complete.');
      } finally {
        cleanupCapture(image);
      }
    });

  const authenticate = () =>
    runOperation('authenticating', async () => {
      setNotice('Sending a frame for identity and liveness checks…');
      const image = await captureImage(true);
      try {
        const response = await authenticateIdentity(image, userId.trim());
        setResult({ kind: 'authentication', value: response });
        setNotice(response.message);
      } finally {
        cleanupCapture(image);
      }
    });

  const enroll = () =>
    runOperation('enrolling', async () => {
      const normalizedUserId = userId.trim();
      if (!normalizedUserId) {
        throw new Error('Enter a user ID before enrolling.');
      }

      const images: CapturedImage[] = [];
      try {
        for (let index = 0; index < 5; index += 1) {
          setNotice(`Capturing enrollment frame ${index + 1} of 5…`);
          images.push(await captureImage());
          if (index < 4) await delay(250);
        }

        setNotice('Sending enrollment frames to the backend…');
        const response = await enrollIdentity(
          normalizedUserId,
          displayName.trim() || normalizedUserId,
          images,
        );
        setResult({ kind: 'enrollment', value: response });
        setNotice(response.message);
      } finally {
        images.forEach(cleanupCapture);
      }
    });

  const askForCamera = async () => {
    try {
      const response = await requestPermission();
      setNotice(
        response.granted
          ? 'Camera access granted. Center your face in the preview.'
          : 'Camera access is required to capture a face.',
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not request camera access.');
    }
  };

  const openSettings = async () => {
    try {
      await Linking.openSettings();
    } catch {
      Alert.alert('Settings unavailable', 'Open your device settings to allow camera access.');
    }
  };

  const busy = operation !== 'idle';
  const cameraGranted = permission?.granted === true;
  const displayedFaceBox = faceBox
    ? getDisplayedFaceBox(faceBox, frameSize, cameraSize)
    : null;

  const onCameraLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setCameraSize({ width, height });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Face authentication</Text>
        <Text style={styles.subtitle}>Identity matching with a monocular liveness check.</Text>

        <View style={styles.cameraFrame} onLayout={onCameraLayout}>
          {cameraGranted ? (
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="front"
              mirror
              animateShutter={false}
              onCameraReady={() => setCameraReady(true)}
            />
          ) : (
            <View style={styles.cameraPlaceholder}>
              <Text style={styles.placeholderText}>Camera preview</Text>
              <Pressable
                accessibilityRole="button"
                style={styles.primaryButton}
                onPress={
                  permission?.canAskAgain === false
                    ? () => void openSettings()
                    : () => void askForCamera()
                }
              >
                <Text style={styles.primaryButtonText}>
                  {permission?.canAskAgain === false ? 'Open settings' : 'Allow camera access'}
                </Text>
              </Pressable>
            </View>
          )}
          {cameraGranted && displayedFaceBox ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={[styles.faceBox, displayedFaceBox]}>
                <View style={styles.faceMarker} />
              </View>
            </View>
          ) : null}
        </View>
        {cameraGranted ? <Text style={styles.trackingMessage}>{trackingMessage}</Text> : null}

        <Text style={styles.notice} accessibilityLiveRegion="polite">
          {notice}
        </Text>

        <Text style={styles.label}>User ID</Text>
        <TextInput
          accessibilityLabel="User ID"
          autoCapitalize="none"
          onChangeText={setUserId}
          placeholder="Required for enrollment; optional for authentication"
          style={styles.input}
          value={userId}
        />
        <Text style={styles.label}>Display name</Text>
        <TextInput
          accessibilityLabel="Display name"
          onChangeText={setDisplayName}
          placeholder="Optional"
          style={styles.input}
          value={displayName}
        />

        <View style={styles.actions}>
          <ActionButton
            disabled={!cameraReady || busy}
            label={operation === 'tracking' ? 'Checking…' : 'Check face'}
            onPress={checkFace}
          />
          <ActionButton
            disabled={!cameraReady || busy}
            label={operation === 'authenticating' ? 'Checking…' : 'Authenticate'}
            onPress={authenticate}
            primary
          />
          <ActionButton
            disabled={!cameraReady || busy}
            label={operation === 'enrolling' ? 'Enrolling…' : 'Enroll (5 frames)'}
            onPress={enroll}
          />
        </View>

        {result ? <ResultCard result={result} /> : null}

        <Text style={styles.privacyNote}>
          Captured frames are sent to your configured backend. Enrollment stores face embeddings
          on that backend.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function ActionButton({
  disabled,
  label,
  onPress,
  primary = false,
}: {
  disabled: boolean;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        primary ? styles.primaryButton : styles.secondaryButton,
        disabled && styles.disabledButton,
      ]}
    >
      <Text style={primary ? styles.primaryButtonText : styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function ResultCard({ result }: { result: Result }) {
  if (result.kind === 'tracking') {
    return (
      <View style={styles.resultCard}>
        <Text style={styles.resultTitle}>Face check</Text>
        <Text>Faces detected: {result.value.face_count}</Text>
      </View>
    );
  }

  if (result.kind === 'enrollment') {
    return (
      <View style={styles.resultCard}>
        <Text style={styles.resultTitle}>Enrollment</Text>
        <Text>User: {result.value.user_id}</Text>
        <Text>Embeddings stored: {result.value.embedding_size}</Text>
        <Text>{result.value.message}</Text>
      </View>
    );
  }

  const authentication = result.value;
  return (
    <View style={styles.resultCard}>
      <Text style={styles.resultTitle}>Authentication: {authentication.decision}</Text>
      <Text>Matched user: {authentication.matched_user ?? 'Unknown'}</Text>
      <Text>Identity score: {authentication.identity_score.toFixed(3)}</Text>
      <Text>Liveness score: {authentication.liveness_score.toFixed(3)}</Text>
      <Text>{authentication.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f6f8',
  },
  content: {
    padding: 20,
    paddingBottom: 36,
    gap: 12,
  },
  title: {
    color: '#17202a',
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: '#59636e',
    fontSize: 15,
    marginBottom: 4,
  },
  cameraFrame: {
    position: 'relative',
    height: 320,
    overflow: 'hidden',
    borderRadius: 10,
    backgroundColor: '#1c2228',
  },
  camera: {
    flex: 1,
  },
  faceBox: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#22c55e',
    borderRadius: 4,
  },
  faceMarker: {
    position: 'absolute',
    top: -11,
    left: '50%',
    marginLeft: -8,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#22c55e',
  },
  trackingMessage: {
    marginTop: -7,
    color: '#227a3a',
    fontSize: 13,
  },
  cameraPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  placeholderText: {
    color: '#fff',
    fontSize: 16,
  },
  label: {
    color: '#27313b',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: -6,
  },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#cbd2d9',
    borderRadius: 7,
    backgroundColor: '#fff',
    color: '#17202a',
  },
  actions: {
    gap: 9,
    marginTop: 4,
  },
  button: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 7,
  },
  primaryButton: {
    backgroundColor: '#175cd3',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#cbd2d9',
    backgroundColor: '#fff',
  },
  disabledButton: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#27313b',
    fontSize: 15,
    fontWeight: '600',
  },
  notice: {
    minHeight: 22,
    color: '#34445a',
  },
  resultCard: {
    gap: 5,
    padding: 14,
    borderWidth: 1,
    borderColor: '#d8dde3',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  resultTitle: {
    marginBottom: 3,
    color: '#17202a',
    fontSize: 16,
    fontWeight: '700',
  },
  privacyNote: {
    marginTop: 6,
    color: '#59636e',
    fontSize: 12,
    lineHeight: 17,
  },
});
