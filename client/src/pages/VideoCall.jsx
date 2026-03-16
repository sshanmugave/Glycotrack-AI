// ============================================
// GlycoTrack AI - Video Call Page
// Jitsi Meet integration for telemedicine
// ============================================

import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Phone,
  MessageSquare,
  Maximize,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function VideoCall() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [joined, setJoined] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);

  const roomName = `glycotrack-appointment-${appointmentId}`;
  const jitsiUrl = `https://meet.jit.si/${roomName}#userInfo.displayName="${encodeURIComponent(user?.name || 'User')}"`;

  const handleEndCall = () => {
    setJoined(false);
    if (user?.role === 'doctor') {
      navigate('/doctor/appointments');
    } else {
      navigate('/appointments');
    }
  };

  return (
    <div className="flex h-screen flex-col bg-gray-900">
      {/* Top Controls Bar */}
      <div className="flex items-center justify-between bg-gray-800 px-4 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          <button
            onClick={handleEndCall}
            className="rounded-lg bg-gray-700 p-2 text-gray-300 hover:bg-gray-600 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-sm font-semibold text-white flex items-center gap-2">
              <Video className="h-4 w-4 text-blue-400" />
              GlycoTrack Telemedicine
            </h1>
            <p className="text-xs text-gray-400">Room: {roomName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-green-900/50 px-3 py-1 text-xs text-green-400">
            <Shield className="h-3 w-3" />
            Encrypted
          </span>
          <button
            onClick={() => setFullScreen(!fullScreen)}
            className="rounded-lg bg-gray-700 p-2 text-gray-300 hover:bg-gray-600 transition-colors"
          >
            <Maximize className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Video Area */}
      <div className="flex-1 relative">
        {!joined ? (
          <div className="flex h-full flex-col items-center justify-center gap-6 p-8">
            <div className="rounded-full bg-blue-600/20 p-8">
              <Video className="h-16 w-16 text-blue-400" />
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-white">Ready to Connect?</h2>
              <p className="mt-2 text-sm text-gray-400 max-w-md">
                You're about to join a secure telemedicine video call. Make sure your camera and microphone are enabled.
              </p>
              <p className="mt-3 text-xs text-gray-500">
                Powered by Jitsi Meet &middot; End-to-end encrypted
              </p>
            </div>

            <div className="flex flex-col items-center gap-3">
              <button
                onClick={() => setJoined(true)}
                className="flex items-center gap-3 rounded-2xl bg-blue-600 px-8 py-4 text-base font-semibold text-white shadow-lg hover:bg-blue-700 transition-all hover:shadow-xl"
              >
                <Video className="h-5 w-5" />
                Join Video Call
              </button>
              <button
                onClick={handleEndCall}
                className="text-sm text-gray-400 hover:text-gray-300 transition-colors"
              >
                Go back
              </button>
            </div>

            {/* Pre-call info */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 max-w-lg w-full">
              <div className="rounded-xl bg-gray-800 p-3 text-center">
                <Video className="mx-auto h-5 w-5 text-blue-400" />
                <p className="mt-1 text-xs text-gray-400">HD Video</p>
              </div>
              <div className="rounded-xl bg-gray-800 p-3 text-center">
                <Mic className="mx-auto h-5 w-5 text-green-400" />
                <p className="mt-1 text-xs text-gray-400">Clear Audio</p>
              </div>
              <div className="rounded-xl bg-gray-800 p-3 text-center">
                <MessageSquare className="mx-auto h-5 w-5 text-purple-400" />
                <p className="mt-1 text-xs text-gray-400">In-call Chat</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full">
            {/* Jitsi iframe embed */}
            <iframe
              src={jitsiUrl}
              className="h-full w-full border-0"
              allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
              title="GlycoTrack Telemedicine Video Call"
            />
          </div>
        )}
      </div>

      {/* Bottom Controls (when in call) */}
      {joined && (
        <div className="flex items-center justify-center gap-4 bg-gray-800 px-4 py-3">
          <button
            onClick={handleEndCall}
            className="flex items-center gap-2 rounded-full bg-red-600 px-6 py-3 text-sm font-medium text-white hover:bg-red-700 transition-colors shadow-lg"
          >
            <Phone className="h-4 w-4 rotate-[135deg]" />
            End Call
          </button>
        </div>
      )}
    </div>
  );
}
