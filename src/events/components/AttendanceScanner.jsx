import { useEffect, useId, useRef, useState } from "react";
import { Camera, LoaderCircle, ScanLine, Square } from "lucide-react";
import { Html5Qrcode, Html5QrcodeScannerState } from "html5-qrcode";
import { attendanceTokenFromPayload } from "../lib/attendance.js";
import { checkInRegistration } from "../services/attendanceService.js";
import Alert from "./Alert.jsx";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

function cameraErrorMessage(error) {
  switch (error?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError": return "Camera permission was denied. Allow camera access in your browser settings and try again.";
    case "NotFoundError":
    case "DevicesNotFoundError": return "No camera was found. Connect a camera and try again.";
    case "NotReadableError":
    case "TrackStartError": return "The camera is already in use by another application or browser tab. Close it and try again.";
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError": return "A usable camera could not be selected. Try another connected camera.";
    case "SecurityError": return "The browser blocked camera access. Open this page over HTTPS (or localhost) and try again.";
    default: return error?.message || "The camera could not be started. Please try again.";
  }
}

async function releaseScanner(instance) {
  if (!instance) return;
  try {
    if (instance.isScanning) await instance.stop();
  } catch (error) {
    console.warn("[AttendanceScanner] Camera stop did not complete cleanly.", error?.name || error);
  }
  try {
    instance.clear();
  } catch (error) {
    console.warn("[AttendanceScanner] Scanner cleanup did not complete cleanly.", error?.name || error);
  }
}

function afterRender() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

export default function AttendanceScanner({ eventId, onCheckedIn }) {
  const elementId = useId().replace(/:/g, "");
  const scannerRef = useRef(null);
  const generationRef = useRef(0);
  const processingRef = useRef(false);
  const mountedRef = useRef(true);
  const [phase, setPhase] = useState("idle");
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const isCurrent = (generation) => mountedRef.current && generation === generationRef.current;

  const closeCamera = async () => {
    console.info("[AttendanceScanner] Stop camera requested.");
    const generation = ++generationRef.current;
    const instance = scannerRef.current;
    scannerRef.current = null;
    processingRef.current = false;
    if (mountedRef.current) setPhase(instance ? "stopping" : "idle");
    await releaseScanner(instance);
    if (isCurrent(generation)) {
      setPhase("idle");
      console.info("[AttendanceScanner] Camera stopped.");
    }
  };

  const startCamera = async () => {
    if (phase !== "idle" || scannerRef.current) return;
    setError(null);
    setMessage(null);
    if (!window.isSecureContext) {
      setError("Camera access requires HTTPS (or localhost). Open the secure website URL and try again.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser does not provide camera access. Use a current browser over HTTPS.");
      return;
    }

    const generation = ++generationRef.current;
    setPhase("starting");
    await afterRender();
    if (!isCurrent(generation)) return;
    if (!document.getElementById(elementId)) {
      setPhase("idle");
      setError("The scanner preview could not be prepared. Please try opening the camera again.");
      return;
    }

    let instance;
    try {
      console.info("[AttendanceScanner] Requesting an available video input.");
      const cameras = await Html5Qrcode.getCameras();
      if (!isCurrent(generation)) return;
      if (!cameras.length) {
        setPhase("idle");
        setError("No camera was found. Connect a camera and try again.");
        return;
      }
      const preferred = cameras.find((camera) => /back|rear|environment/i.test(camera.label)) || cameras[0];
      instance = new Html5Qrcode(elementId, { verbose: false });
      scannerRef.current = instance;
      await instance.start(
        preferred.id,
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          console.info("[AttendanceScanner] QR frame decoded.");
          const attendanceToken = attendanceTokenFromPayload(decodedText);
          if (!attendanceToken) {
            console.info("[AttendanceScanner] Decoded QR payload rejected by attendance validation.");
            return;
          }
          if (processingRef.current || !isCurrent(generation)) {
            console.info("[AttendanceScanner] Duplicate or stale QR detection ignored.");
            return;
          }
          processingRef.current = true;
          setPhase("processing");
          try {
            if (instance.isScanning) {
              console.info("[AttendanceScanner] Pausing scanner for attendance request.");
              instance.pause(true);
            }
            console.info("[AttendanceScanner] Starting attendance request.");
            const result = await checkInRegistration({ eventId, attendanceToken });
            if (!isCurrent(generation)) return;
            console.info("[AttendanceScanner] Attendance request completed successfully.");
            setMessage(result.alreadyCheckedIn ? "This attendee is already checked in." : "Attendance recorded successfully.");
            onCheckedIn?.(result);
          } catch (scanError) {
            console.warn("[AttendanceScanner] Attendance request failed.", scanError?.code || scanError?.name || "unknown");
            if (isCurrent(generation)) setError(scanError.message || "Attendance could not be recorded. Try again or check the connection.");
          } finally {
            if (isCurrent(generation)) setPhase("scanning");
            processingRef.current = false;
          }
        },
        () => { /* Invalid frames are expected while continuously scanning. */ }
      );
      if (!isCurrent(generation)) {
        if (scannerRef.current === instance) scannerRef.current = null;
        await releaseScanner(instance);
        return;
      }
      setPhase("scanning");
      console.info("[AttendanceScanner] Camera preview started.");
    } catch (startError) {
      if (scannerRef.current === instance) scannerRef.current = null;
      await releaseScanner(instance);
      if (isCurrent(generation)) {
        console.warn("[AttendanceScanner] Camera initialization failed.", startError?.name || startError);
        setPhase("idle");
        setError(cameraErrorMessage(startError));
      }
    }
  };

  const scanAnother = () => {
    if (scannerRef.current?.getState?.() === Html5QrcodeScannerState.PAUSED) {
      try {
        console.info("[AttendanceScanner] Resuming scanner for another attendee.");
        scannerRef.current.resume();
      } catch (resumeError) {
        setError(cameraErrorMessage(resumeError));
        return;
      }
    }
    setMessage(null);
    setError(null);
    setPhase("scanning");
  };

  /*useEffect(() => () => {
    mountedRef.current = false;
    generationRef.current += 1;
    const instance = scannerRef.current;
    scannerRef.current = null;
    void releaseScanner(instance);
  }, []);*/
  useEffect(() => {
    mountedRef.current = true;
    console.info("[AttendanceScanner] Mounted.");
    return () => {
      console.info("[AttendanceScanner] Unmounting; releasing camera resources.");
      mountedRef.current = false;
      generationRef.current += 1;
      const instance = scannerRef.current;
      scannerRef.current = null;
      void releaseScanner(instance);
    };
  }, []);

  const opening = phase === "starting" || phase === "stopping";
  const cameraOpen = phase !== "idle";
  const pausedForResult = (message || error)
    && phase === "scanning"
    && scannerRef.current?.getState?.() === Html5QrcodeScannerState.PAUSED;

  return (
    <section className={`${commonStyles.card} ${styles.scanner}`} aria-label="Attendance check-in">
      <div>
        <h2 className={commonStyles.cardTitle}>Attendance check-in</h2>
        <p className={commonStyles.cardSubtle}>Scan an attendee’s event-pass QR code. Registration details are never encoded in the QR code.</p>
      </div>
      {cameraOpen && <div id={elementId} className={styles.scannerViewport} aria-live="polite" />}
      {opening && <p className={styles.scannerStatus}><LoaderCircle size={17} aria-hidden="true" /> Preparing camera preview…</p>}
      <div className={commonStyles.btnRow}>
        {!cameraOpen ? <button type="button" className={commonStyles.btn} onClick={startCamera}><Camera size={17} /> Start camera</button>
          : <button type="button" className={commonStyles.btnOutline} onClick={() => void closeCamera()} disabled={opening}><Square size={16} /> Stop camera</button>}
        {pausedForResult && <button type="button" className={commonStyles.btn} onClick={scanAnother}><ScanLine size={17} /> Scan another</button>}
      </div>
      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="danger" title={cameraOpen ? "Check-in unavailable" : "Camera unavailable"}>{error}</Alert>}
    </section>
  );
}
