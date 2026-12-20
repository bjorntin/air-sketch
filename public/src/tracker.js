let model;
let lastDetectTs = 0;

async function createModel() {
  const { FilesetResolver, HandLandmarker } = await import('../mediapipe/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks('./mediapipe/wasm');
  const create = delegate => HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: './mediapipe/hand_landmarker.task', delegate },
    runningMode: 'VIDEO',
    numHands: 1,
  });
  try {
    return await create('GPU');
  } catch {
    return create('CPU');
  }
}

function stopTracks(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

export class Tracker {
  constructor(video, onFrame, onError) {
    this.video = video;
    this.onFrame = onFrame;
    this.onError = onError;
    this.session = 0;
  }

  stop() {
    this.session++;
    cancelAnimationFrame(this.frame);
    this.video.onerror = null;
    stopTracks(this.video.srcObject);
    this.video.srcObject = null;
  }

  async start(facingMode) {
    this.stop();
    const session = this.session;
    const video = this.video;
    if (!window.isSecureContext) {
      this.onError('Secure connection needed', 'Open Air Sketch over HTTPS or on localhost.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.onError('Camera unavailable', 'Open this page in a browser with camera access.');
      return;
    }
    let stage = 'camera';
    const fail = error => {
      if (session !== this.session) return;
      this.stop();
      if (stage === 'tracking' && error.target !== video && error.type !== 'ended') {
        model = null;
        this.onError('Tracking unavailable', 'Check your connection and try again.');
      } else if (['NotAllowedError', 'SecurityError'].includes(error.name)) {
        this.onError('Camera access blocked', 'Allow camera access in your browser settings, then retry.');
      } else {
        this.onError('Camera unavailable', 'Close other camera apps or try another camera.');
      }
    };

    try {
      const portrait = matchMedia('(orientation: portrait)').matches;
      const [width, height] = portrait ? [720, 1280] : [1280, 720];
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode, width: { ideal: width }, height: { ideal: height },
            aspectRatio: { ideal: width / height }, frameRate: { ideal: 30 },
          },
          audio: false,
        });
      } catch (error) {
        if (session !== this.session) return;
        if (!['OverconstrainedError', 'ConstraintNotSatisfiedError', 'TypeError'].includes(error.name)) throw error;
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false });
      }
      if (session !== this.session) {
        stopTracks(stream);
        return;
      }
      video.srcObject = stream;
      const [track] = stream.getVideoTracks();
      track.onended = fail;
      video.onerror = fail;
      const mirrored = (track.getSettings().facingMode || facingMode) === 'user';
      video.classList.toggle('mirror', mirrored);
      await video.play();
      if (session !== this.session) return;
      stage = 'tracking';
      model ??= createModel().catch(error => {
        model = null;
        throw error;
      });
      const detector = await model;
      let lastFrame = -1;
      const tick = () => {
        if (session !== this.session) return;
        if (video.readyState >= 2 && video.currentTime !== lastFrame) {
          lastFrame = video.currentTime;
          const now = Math.max(lastDetectTs + 1, performance.now());
          lastDetectTs = now;
          try {
            const { landmarks } = detector.detectForVideo(video, now);
            this.onFrame(landmarks[0], now, {
              width: video.clientWidth, height: video.clientHeight,
              videoWidth: video.videoWidth, videoHeight: video.videoHeight, mirrored,
            });
          } catch (error) {
            fail(error);
            return;
          }
        }
        this.frame = requestAnimationFrame(tick);
      };
      tick();
    } catch (error) {
      fail(error);
    }
  }
}
