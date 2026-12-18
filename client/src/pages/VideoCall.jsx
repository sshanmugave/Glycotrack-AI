import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Video,
  Mic,
  Phone,
  MessageSquare,
  Maximize,
  Minimize,
  Shield,
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function VideoCall() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [joined, setJoined] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [mediaStatus, setMediaStatus] = useState('checking'); // 'checking' | 'ready' | 'audio-only' | 'denied' | 'missing' | 'unsupported'
  const [mediaMessage, setMediaMessage] = useState('');
  const containerRef = useRef(null);

  const safeAppointmentId = (appointmentId || '').trim();
  const roomName = safeAppointmentId
    ? `glycotrack-appointment-${safeAppointmentId}`
    : 'glycotrack-consultation';
  const jitsiUrl = `https://meet.jit.si/${encodeURIComponent(
    roomName
  )}#userInfo.displayName="${encodeURIComponent(user?.name || 'User')}"`;

  const checkMediaPermissions = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMediaStatus('unsupported');
      setMediaMessage(
        'Camera and microphone check requires HTTPS or localhost in a supported browser. You can still join via in-call chat.'
      );
      return;
    }

    setMediaStatus('checking');
    setMediaMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMediaStatus('ready');
      setMediaMessage('Camera and microphone permissions are ready.');
    } catch (err) {
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setMediaStatus('denied');
        setMediaMessage(
          'Camera or microphone permission was denied. Allow access in your browser site settings or join in listen/chat mode.'
        );
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        // Fallback check for audio-only microphone availability
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioStream.getTracks().forEach((track) => track.stop());
          setMediaStatus('audio-only');
          setMediaMessage('No camera detected, but your microphone is ready for voice consultation.');
        } catch {
          setMediaStatus('missing');
          setMediaMessage(
            'No camera or microphone hardware was detected. Connect a device or join in chat/view-only mode.'
          );
        }
      } else {
        setMediaStatus('denied');
        setMediaMessage(
          'Unable to access camera/microphone right now (device may be busy in another app). You can still join the room.'
        );
      }
    }
  }, []);

  useEffect(() => {
    checkMediaPermissions();
  }, [checkMediaPermissions]);

  const toggleFullScreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
        setFullScreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setFullScreen(false);
      }
    } catch {
      setFullScreen((prev) => !prev);
    }
  };

  const handleEndCall = () => {
    setJoined(false);
    if (user?.role === 'doctor') {
      navigate('/doctor/appointments');
    } else {
      navigate('/appointments');
    }
  };

  const isDeviceIssue = ['denied', 'missing', 'unsupported'].includes(mediaStatus);

  return (
    <div ref={containerRef} className="flex h-screen flex-col bg-slate-950 text-white">
      {/* Studio Top Bar */}
      <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleEndCall}
            aria-label="Leave video consultation"
            className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white">
              <Activity className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-white">
                GlycoTrack Telemedicine Session
              </h1>
              <p className="truncate text-xs text-slate-400">Room: {roomName}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-800 bg-emerald-950/60 px-3 py-1 text-xs font-medium text-emerald-400">
            <Shield className="h-3.5 w-3.5" />
            Encrypted Jitsi Meet
          </span>
          <button
            type="button"
            onClick={toggleFullScreen}
            aria-label="Toggle fullscreen"
            className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
          >
            {fullScreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Call Stage */}
      <main className="relative flex-1 overflow-y-auto">
        {!joined ? (
          <div className="flex min-h-full flex-col items-center justify-center px-6 py-10">
            <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center shadow-2xl">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-600/20 text-primary-400 ring-1 ring-primary-500/30">
                <Video className="h-8 w-8" />
              </div>

              <h2 className="mt-5 text-2xl font-semibold tracking-tight text-white">
                Ready for Your Consultation?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Joining as <strong className="text-slate-200">{user?.name || 'Participant'}</strong>.
              </p>

              {/* Device & Permission Status */}
              <div
                className={`mt-5 rounded-xl border p-3.5 text-left text-xs ${
                  isDeviceIssue
                    ? 'border-amber-700/60 bg-amber-950/40 text-amber-200'
                    : mediaStatus === 'ready' || mediaStatus === 'audio-only'
                    ? 'border-emerald-800/70 bg-emerald-950/40 text-emerald-200'
                    : 'border-slate-700 bg-slate-950/60 text-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {isDeviceIssue ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                    <p className="leading-relaxed">
                      {mediaStatus === 'checking'
                        ? 'Checking camera and microphone availability...'
                        : mediaMessage}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={checkMediaPermissions}
                    aria-label="Recheck camera and microphone permissions"
                    className="shrink-0 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 transition-colors inline-flex items-center gap-1"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Recheck
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <Video className="mx-auto h-4 w-4 text-primary-400" />
                  <p className="mt-1.5 text-xs font-medium text-slate-300">HD Video</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <Mic className="mx-auto h-4 w-4 text-emerald-400" />
                  <p className="mt-1.5 text-xs font-medium text-slate-300">Clear Audio</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <MessageSquare className="mx-auto h-4 w-4 text-slate-300" />
                  <p className="mt-1.5 text-xs font-medium text-slate-300">Session Chat</p>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-3">
                <Button size="lg" icon={Video} onClick={() => setJoined(true)} className="w-full">
                  {isDeviceIssue ? 'Join in Chat / Listen Mode' : 'Join Telemedicine Room'}
                </Button>
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Return to Appointments
                </button>
              </div>
            </div>
          </div>
        ) : (
          <iframe
            src={jitsiUrl}
            className="h-full w-full border-0"
            allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
            title="GlycoTrack Telemedicine Video Call"
          />
        )}
      </main>

      {/* Bottom In-Call Controls */}
      {joined && (
        <footer className="flex items-center justify-center border-t border-slate-800 bg-slate-900 px-4 py-3">
          <Button variant="danger" onClick={handleEndCall} className="rounded-full px-6">
            <Phone className="h-4 w-4 rotate-[135deg]" />
            End Consultation
          </Button>
        </footer>
      )}
    </div>
  );
}
