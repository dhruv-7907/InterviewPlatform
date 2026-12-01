import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  RefreshCw,
  Mic,
  MicOff,
  User,
  Radio,
  Sparkles,
  Maximize2,
  Minimize2,
  Video,
  VideoOff,
  MessageSquare,
  PhoneOff,
  X
} from 'lucide-react';

export const PERSONAS = [
  {
    id: 'priya',
    name: 'Priya Sharma',
    gender: 'female',
    role: 'Principal .NET Solutions Architect',
    company: 'Azure Cloud Platforms',
    tags: ['C#', 'ASP.NET Core', 'Microservices'],
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    fallbackAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Priya&gender=female&facialHairProbability=0',
    preferredVoiceType: 'female'
  },
  {
    id: 'vikram',
    name: 'Vikram Mehta',
    gender: 'male',
    role: 'Senior Technical Lead (.NET + React)',
    company: 'Fintech Core Systems',
    tags: ['EF Core', 'High Throughput', 'SQL Optimization'],
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    fallbackAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Vikram&gender=male',
    preferredVoiceType: 'male'
  },
  {
    id: 'sarah',
    name: 'Sarah Jenkins',
    gender: 'female',
    role: 'Staff Full-Stack Architect',
    company: 'NextGen Silicon Labs',
    tags: ['Clean Architecture', 'CQRS', 'React 19'],
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80',
    fallbackAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah&gender=female&facialHairProbability=0',
    preferredVoiceType: 'female'
  },
  {
    id: 'amit',
    name: 'Amit Verma',
    gender: 'male',
    role: 'Director of Engineering & Hiring Lead',
    company: 'Global Software Group',
    tags: ['System Design', 'Scalability', 'Design Patterns'],
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
    fallbackAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Amit&gender=male',
    preferredVoiceType: 'male'
  },
  {
    id: 'ananya',
    name: 'Ananya Roy',
    gender: 'female',
    role: 'Lead Frontend & React Engineer',
    company: 'InnovateX Labs',
    tags: ['React', 'Redux / Zustand', 'Web Performance'],
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    fallbackAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ananya&gender=female&facialHairProbability=0',
    preferredVoiceType: 'female'
  },
  {
    id: 'david',
    name: 'David Chen',
    gender: 'male',
    role: 'Principal Backend & Distributed Systems Lead',
    company: 'Distributed Edge Inc.',
    tags: ['Web API', 'Distributed Caching', 'SignalR'],
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80',
    fallbackAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=David&gender=male',
    preferredVoiceType: 'male'
  }
];

export const InterviewerPersonaStage = ({
  persona = PERSONAS[0],
  onNextPersona,
  isSpeaking = false,
  isListening = false,
  isSubmitting = false,
  onStopSpeaking,
  voices = [],
  selectedVoice,
  onSelectVoice,
  secondsLeft = 25 * 60,
  initialMinutes = 25,
  questionType = 'Theory',
  currentQuestionText = '',
  questionOrder = 1,
  transcript = '',
  interimTranscript = '',
  onStartListening,
  onStopListening,
  onFinishAnswer,
  onEndSession,
  messages = []
}) => {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [showTranscriptDrawer, setShowTranscriptDrawer] = useState(false);

  const avatarSrc = failedAvatarUrl === persona.avatar ? persona.fallbackAvatar : persona.avatar;

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  const totalSeconds = initialMinutes * 60;
  const elapsedPercent = Math.min(100, Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100));
  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;
  const liveAnswerText = `${transcript} ${interimTranscript}`.trim();
  const stageTurnLabel = isSpeaking
    ? 'Speaking...'
    : isSubmitting
    ? 'Evaluating...'
    : isListening
    ? 'Listening...'
    : 'Your turn';
  const captionText = liveAnswerText || currentQuestionText;

  return (
    <div className="card shadow-lg border-0 overflow-hidden bg-dark text-white position-relative h-100 d-flex flex-column" style={{ borderRadius: '16px' }}>
      {/* Top Overlay Bar */}
      <div className="position-absolute top-0 start-0 end-0 p-3 d-flex justify-content-between align-items-center" style={{ zIndex: 10, background: 'linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)' }}>
        {/* Live Status Badge */}
        <div className="d-flex align-items-center gap-2">
          <span className="badge bg-danger text-white d-flex align-items-center gap-1 px-2.5 py-1 text-uppercase" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
            <span className="rounded-circle bg-white" style={{ width: '6px', height: '6px', animation: 'blink 1.2s infinite' }} />
            <span>LIVE 1-ON-1</span>
          </span>

          {isSpeaking ? (
            <span className="badge bg-primary bg-opacity-75 border border-primary text-white d-flex align-items-center gap-1.5 py-1 px-2" style={{ fontSize: '0.75rem' }}>
              <span className="spinner-grow spinner-grow-sm" style={{ width: '0.5rem', height: '0.5rem' }} role="status" />
              <span>Speaking Question...</span>
            </span>
          ) : isSubmitting ? (
            <span className="badge bg-warning text-dark d-flex align-items-center gap-1.5 py-1 px-2" style={{ fontSize: '0.75rem' }}>
              <Sparkles size={12} />
              <span>Analyzing Your Answer...</span>
            </span>
          ) : isListening ? (
            <span className="badge bg-success bg-opacity-75 border border-success text-white d-flex align-items-center gap-1.5 py-1 px-2" style={{ fontSize: '0.75rem' }}>
              <span className="rounded-circle bg-success" style={{ width: '8px', height: '8px' }} />
              <span>Listening to You...</span>
            </span>
          ) : (
            <span className="badge bg-secondary bg-opacity-50 text-light py-1 px-2" style={{ fontSize: '0.75rem' }}>
              Ready for Answer
            </span>
          )}
        </div>

        {/* Change Interviewer Switch Button */}
        <div className="d-flex align-items-center gap-2">
          {onNextPersona && (
            <button
              onClick={onNextPersona}
              className="btn btn-sm btn-outline-light border-secondary bg-dark bg-opacity-50 d-flex align-items-center gap-1.5 py-1 px-2.5 shadow-sm"
              style={{ fontSize: '0.78rem', backdropFilter: 'blur(6px)' }}
              title="Switch to another interviewer persona"
            >
              <RefreshCw size={13} className="text-info" />
              <span>Switch Interviewer</span>
            </button>
          )}

          {isSpeaking && onStopSpeaking && (
            <button
              onClick={onStopSpeaking}
              className="btn btn-sm btn-danger d-flex align-items-center gap-1 py-1 px-2 shadow-sm"
              style={{ fontSize: '0.75rem' }}
              title="Stop voice playback"
            >
              <VolumeX size={14} />
              <span>Skip Voice</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="btn btn-sm btn-outline-light border-secondary bg-dark bg-opacity-50 d-flex align-items-center justify-content-center shadow-sm"
            style={{ width: '32px', height: '30px', borderRadius: '8px', backdropFilter: 'blur(6px)' }}
            title="Fullscreen call view"
            aria-label="Fullscreen call view"
          >
            <Maximize2 size={14} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Main Video Stage / Conference Area */}
      <div
        className="d-flex flex-column align-items-center justify-content-center position-relative py-5 px-3 flex-grow-1"
        style={{
          minHeight: '380px',
          background: 'radial-gradient(circle at center, #1e293b 0%, #0f172a 70%, #020617 100%)',
          overflow: 'hidden'
        }}
      >
        {/* Ambient Glow when speaking */}
        {isSpeaking && (
          <div
            className="position-absolute rounded-circle"
            style={{
              width: '320px',
              height: '320px',
              background: 'radial-gradient(circle, rgba(59, 130, 246, 0.25) 0%, rgba(59, 130, 246, 0) 70%)',
              filter: 'blur(25px)',
              pointerEvents: 'none'
            }}
          />
        )}

        {/* Interviewer Center Portrait Box */}
        <div className="position-relative text-center my-auto">
          {/* Outer Ripple Circle */}
          <div
            className={`rounded-circle p-1.5 mx-auto transition-all ${
              isSpeaking ? 'speaking-pulse-ring border-primary' : 'border-secondary-subtle'
            }`}
            style={{
              width: '168px',
              height: '168px',
              border: isSpeaking ? '4px solid #3b82f6' : '3px solid #334155',
              transition: 'all 0.3s ease',
              boxShadow: isSpeaking
                ? '0 0 25px rgba(59, 130, 246, 0.6), inset 0 0 15px rgba(59, 130, 246, 0.4)'
                : '0 8px 24px rgba(0, 0, 0, 0.6)'
            }}
          >
            <img
              src={avatarSrc}
              alt={persona.name}
              onError={() => setFailedAvatarUrl(persona.avatar)}
              className="rounded-circle w-100 h-100 object-fit-cover shadow"
              style={{ objectPosition: 'top center' }}
            />
          </div>

          {/* Sound Wave Bars directly below avatar when speaking */}
          {isSpeaking && (
            <div
              className="position-absolute start-50 translate-middle-x d-flex align-items-end justify-content-center gap-1 bg-dark bg-opacity-90 px-3 py-1 rounded-pill border border-primary border-opacity-50 shadow"
              style={{ bottom: '-14px', zIndex: 5, height: '26px' }}
            >
              <div className="voice-bar bg-primary" style={{ animationDelay: '0s' }} />
              <div className="voice-bar bg-info" style={{ animationDelay: '0.15s' }} />
              <div className="voice-bar bg-primary" style={{ animationDelay: '0.3s' }} />
              <div className="voice-bar bg-info" style={{ animationDelay: '0.45s' }} />
              <div className="voice-bar bg-primary" style={{ animationDelay: '0.2s' }} />
            </div>
          )}

          {/* Interviewer Name & Details */}
          <div className="mt-3">
            <h5 className="fw-bold text-white mb-1 d-flex align-items-center justify-content-center gap-2">
              <span>{persona.name}</span>
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle small px-2 py-1 rounded" style={{ fontSize: '0.68rem' }}>
                AI Interviewer
              </span>
            </h5>
            <p className="text-info small mb-0 fw-semibold" style={{ fontSize: '0.84rem' }}>
              {persona.role}
            </p>
          </div>
        </div>

        {/* Picture-In-Picture Candidate Webcam Box (Bottom Right Corner) */}
        <div
          className="position-absolute bottom-0 end-0 m-3 rounded-3 overflow-hidden shadow-lg border border-secondary"
          style={{
            width: '125px',
            height: '85px',
            backgroundColor: '#090d16',
            zIndex: 15
          }}
        >
          <div className="position-relative w-100 h-100 d-flex flex-column align-items-center justify-content-center">
            {/* User Label */}
            <div
              className="position-absolute top-0 start-0 m-1.5 px-1 rounded text-white small"
              style={{ fontSize: '0.65rem', background: 'rgba(0,0,0,0.65)' }}
            >
              You (Candidate)
            </div>

            {/* Candidate Avatar / Icon */}
            <div
              className={`rounded-circle d-flex align-items-center justify-content-center ${
                isListening ? 'bg-success text-white' : 'bg-secondary bg-opacity-50 text-light'
              }`}
              style={{ width: '34px', height: '34px' }}
            >
              <User size={18} />
            </div>

            {/* Mic / Live Indicator */}
            <div className="position-absolute bottom-0 end-0 m-1.5 d-flex align-items-center gap-1">
              {isListening ? (
                <span className="badge bg-success p-1 rounded-circle" title="Mic active">
                  <Mic size={10} />
                </span>
              ) : (
                <span className="badge bg-secondary p-1 rounded-circle" title="Mic off">
                  <MicOff size={10} />
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar: Voice Tone Sync & Controls */}
      <div className="card-footer bg-black bg-opacity-70 border-top border-secondary py-2 px-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="d-flex align-items-center gap-2 small text-light" style={{ fontSize: '0.78rem' }}>
          <Volume2 size={14} className="text-info" />
          <span className="text-secondary">Voice Output:</span>
          {voices.length > 0 ? (
            <select
              className="form-select form-select-sm bg-dark text-light border-secondary py-0 px-2"
              style={{ fontSize: '0.75rem', width: 'auto' }}
              value={selectedVoice?.name || ''}
              onChange={(e) => {
                const v = voices.find((voice) => voice.name === e.target.value);
                if (v && onSelectVoice) onSelectVoice(v);
              }}
            >
              {voices
                .filter((v) => v.lang.startsWith('en'))
                .map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name.slice(0, 30)}
                  </option>
                ))}
            </select>
          ) : (
            <span className="text-light font-monospace">System Default Natural Voice</span>
          )}
        </div>

        <div className="d-flex align-items-center gap-2 small text-secondary" style={{ fontSize: '0.72rem' }}>
          <Radio size={12} className={isSpeaking ? 'text-primary animate-pulse' : 'text-success'} />
          <span>Real-time Audio Stream</span>
        </div>
      </div>

      {/* Fullscreen Call View Overlay */}
      {isFullscreen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex flex-column"
          style={{
            zIndex: 1080,
            backgroundColor: '#202124',
            padding: '14px 20px 18px',
          }}
        >
          {/* Top Status Bar */}
          <div className="d-flex align-items-center gap-3 mb-3 px-1">
            <div className="d-flex align-items-center gap-2 flex-shrink-0">
              <span
                className="rounded-circle"
                style={{ width: '8px', height: '8px', backgroundColor: '#ea4335', animation: 'blink 1.4s infinite' }}
              />
              <span style={{ fontSize: '14px', fontWeight: 500, color: '#e8eaed' }}>Live</span>
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#ffffff',
                  fontVariantNumeric: 'tabular-nums',
                  marginLeft: '4px',
                }}
              >
                {formattedTime}
              </span>
            </div>

            <div
              className="flex-grow-1 overflow-hidden"
              style={{ height: '3px', backgroundColor: '#3c4043', borderRadius: '999px' }}
            >
              <div
                style={{
                  width: `${elapsedPercent}%`,
                  height: '100%',
                  backgroundColor: '#8ab4f8',
                  transition: 'width 1s linear',
                }}
              />
            </div>

            <div className="d-flex align-items-center gap-2 flex-shrink-0">
              <span style={{ fontSize: '14px', fontWeight: 500, color: '#9aa0a6' }}>
                {questionType}
              </span>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="btn btn-sm d-flex align-items-center justify-content-center"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: '#303134',
                  border: '1px solid #3c4043',
                  color: '#e8eaed',
                }}
                title="Exit fullscreen (Esc)"
                aria-label="Exit fullscreen"
              >
                <Minimize2 size={15} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Main Video Tile */}
          <div
            className="flex-grow-1 position-relative d-flex align-items-center justify-content-center overflow-hidden"
            style={{
              backgroundColor: '#2b2c30',
              borderRadius: '16px',
              border: '1px solid #3c4043',
            }}
          >
            {/* Top-left Status Chip */}
            <div
              className="position-absolute top-0 start-0 m-3"
              style={{
                backgroundColor: '#202124',
                color: '#e8eaed',
                borderRadius: '8px',
                padding: '5px 12px',
                fontSize: '12px',
                fontWeight: 500,
                zIndex: 5,
              }}
            >
              {stageTurnLabel}
            </div>

            {/* Center Interviewer Avatar */}
            <div className="position-relative d-flex align-items-center justify-content-center">
              <div
                className={`rounded-circle overflow-hidden ${isSpeaking ? 'speaking-pulse-ring' : ''}`}
                style={{
                  width: '210px',
                  height: '210px',
                  border: isSpeaking ? '4px solid #8ab4f8' : '3px solid #3c4043',
                  backgroundColor: '#3c4043',
                  boxShadow: isSpeaking
                    ? '0 0 28px rgba(138, 180, 248, 0.45)'
                    : '0 10px 30px rgba(0, 0, 0, 0.45)',
                }}
              >
                <img
                  src={avatarSrc}
                  alt={persona.name}
                  onError={() => setFailedAvatarUrl(persona.avatar)}
                  className="w-100 h-100 object-fit-cover"
                  style={{ objectPosition: 'top center' }}
                />
              </div>
            </div>

            {/* Live Captions Overlay */}
            {showCaptions && captionText && (
              <div
                className="position-absolute start-50 translate-middle-x text-center px-3 py-2"
                style={{
                  bottom: '22px',
                  maxWidth: 'min(680px, 72vw)',
                  backgroundColor: 'rgba(32, 33, 36, 0.88)',
                  border: '1px solid #3c4043',
                  borderRadius: '10px',
                  color: '#ffffff',
                  fontSize: '16px',
                  lineHeight: 1.45,
                  fontWeight: 400,
                  zIndex: 6,
                }}
              >
                {captionText}
              </div>
            )}

            {/* Bottom-left Interviewer Name Chip */}
            <div
              className="position-absolute bottom-0 start-0 m-3 d-flex align-items-center gap-2"
              style={{
                backgroundColor: 'rgba(32, 33, 36, 0.85)',
                borderRadius: '8px',
                padding: '6px 12px',
                zIndex: 5,
              }}
            >
              <span style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>
                {persona.name}
              </span>
              <span style={{ fontSize: '12px', color: '#9aa0a6' }}>Interviewer</span>
            </div>

            {/* Bottom-right Candidate PiP Tile */}
            <div
              className="position-absolute bottom-0 end-0 m-3 d-flex flex-column align-items-center justify-content-center"
              style={{
                width: '185px',
                height: '120px',
                borderRadius: '12px',
                backgroundColor: '#111315',
                border: isListening || isCameraActive ? '1.5px solid #34a853' : '1px solid #3c4043',
                zIndex: 5,
              }}
            >
              <span style={{ fontSize: '13px', fontWeight: 500, color: '#9aa0a6' }}>You</span>
              <span
                className="position-absolute bottom-0 end-0 m-2"
                style={{ color: isListening ? '#34a853' : '#9aa0a6' }}
              >
                {isListening ? <Mic size={13} /> : <MicOff size={13} />}
              </span>
            </div>

            {/* Optional Side Question / Transcript Drawer */}
            {showTranscriptDrawer && (
              <div
                className="position-absolute top-0 end-0 h-100 d-flex flex-column p-3"
                style={{
                  width: '340px',
                  maxWidth: '90vw',
                  backgroundColor: '#202124',
                  borderLeft: '1px solid #3c4043',
                  zIndex: 10,
                }}
              >
                <div className="d-flex justify-content-between align-items-center pb-2 mb-2" style={{ borderBottom: '1px solid #3c4043' }}>
                  <span style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>
                    Question #{questionOrder} &amp; Transcript
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTranscriptDrawer(false)}
                    className="btn btn-sm p-1 text-secondary"
                    aria-label="Close transcript drawer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {currentQuestionText && (
                  <div
                    className="p-2 mb-3"
                    style={{
                      backgroundColor: '#2b2c30',
                      borderRadius: '10px',
                      border: '1px solid #3c4043',
                      fontSize: '13px',
                      color: '#e8eaed',
                    }}
                  >
                    {currentQuestionText}
                  </div>
                )}

                <div className="flex-grow-1 overflow-y-auto d-flex flex-column gap-2">
                  {messages.map((msg, idx) => {
                    const isAI = msg.speaker === 'AI' || msg.speaker === 'Interviewer';
                    return (
                      <div
                        key={idx}
                        className="p-2"
                        style={{
                          backgroundColor: isAI ? '#2b2c30' : '#1e3a5f',
                          borderRadius: '8px',
                          fontSize: '13px',
                          color: '#e8eaed',
                        }}
                      >
                        <div style={{ fontSize: '11px', color: '#9aa0a6', marginBottom: '2px' }}>
                          {isAI ? persona.name : 'You'}
                        </div>
                        <div>{msg.text}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Control Bar */}
          <div className="d-flex flex-wrap align-items-center justify-content-center gap-3 pt-3">
            {/* Mic Button (48px circle) */}
            <button
              type="button"
              onClick={() => (isListening ? onStopListening?.() : onStartListening?.())}
              disabled={isSubmitting}
              className="btn d-flex align-items-center justify-content-center rounded-circle p-0"
              style={{
                width: '48px',
                height: '48px',
                backgroundColor: isListening ? '#34a853' : '#303134',
                border: isListening ? 'none' : '1px solid #3c4043',
                color: '#ffffff',
              }}
              title={isListening ? 'Mute microphone' : 'Start speaking'}
            >
              {isListening ? <Mic size={20} strokeWidth={1.75} /> : <MicOff size={20} strokeWidth={1.75} />}
            </button>

            {/* Camera Button (48px circle) */}
            <button
              type="button"
              onClick={() => setIsCameraActive((prev) => !prev)}
              className="btn d-flex align-items-center justify-content-center rounded-circle p-0"
              style={{
                width: '48px',
                height: '48px',
                backgroundColor: isCameraActive ? '#303134' : '#ea4335',
                border: isCameraActive ? '1px solid #3c4043' : 'none',
                color: '#ffffff',
              }}
              title={isCameraActive ? 'Turn off camera' : 'Turn on camera'}
            >
              {isCameraActive ? <Video size={20} strokeWidth={1.75} /> : <VideoOff size={20} strokeWidth={1.75} />}
            </button>

            {/* CC Captions Toggle (48px circle) */}
            <button
              type="button"
              onClick={() => setShowCaptions((prev) => !prev)}
              className="btn d-flex align-items-center justify-content-center rounded-circle p-0"
              style={{
                width: '48px',
                height: '48px',
                backgroundColor: showCaptions ? '#8ab4f8' : '#303134',
                border: showCaptions ? 'none' : '1px solid #3c4043',
                color: showCaptions ? '#202124' : '#e8eaed',
                fontSize: '13px',
                fontWeight: 700,
              }}
              title={showCaptions ? 'Hide captions' : 'Show captions'}
            >
              CC
            </button>

            {/* Transcript Drawer Toggle (48px circle) */}
            <button
              type="button"
              onClick={() => setShowTranscriptDrawer((prev) => !prev)}
              className="btn d-flex align-items-center justify-content-center rounded-circle p-0"
              style={{
                width: '48px',
                height: '48px',
                backgroundColor: showTranscriptDrawer ? '#8ab4f8' : '#303134',
                border: showTranscriptDrawer ? 'none' : '1px solid #3c4043',
                color: showTranscriptDrawer ? '#202124' : '#e8eaed',
              }}
              title="Toggle question & transcript"
            >
              <MessageSquare size={20} strokeWidth={1.75} />
            </button>

            {/* Finish Answer Pill */}
            <button
              type="button"
              onClick={() => onFinishAnswer?.()}
              disabled={isSubmitting || !liveAnswerText}
              className="btn d-flex align-items-center justify-content-center border-0"
              style={{
                height: '48px',
                padding: '0 24px',
                borderRadius: '999px',
                backgroundColor: '#34a853',
                color: '#ffffff',
                fontSize: '15px',
                fontWeight: 600,
                opacity: isSubmitting || !liveAnswerText ? 0.65 : 1,
              }}
            >
              {isSubmitting ? 'Evaluating...' : 'Finish answer'}
            </button>

            {/* End Call Pill (64x48) */}
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false);
                onEndSession?.();
              }}
              className="btn d-flex align-items-center justify-content-center border-0 p-0"
              style={{
                width: '64px',
                height: '48px',
                borderRadius: '24px',
                backgroundColor: '#ea4335',
                color: '#ffffff',
              }}
              title="End interview"
            >
              <PhoneOff size={20} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}

      {/* Embedded CSS for Speaking Animations */}
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        .speaking-pulse-ring {
          animation: ringPulse 1.8s infinite cubic-bezier(0.4, 0, 0.6, 1);
        }
        @keyframes ringPulse {
          0% { transform: scale(0.98); box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7); }
          70% { transform: scale(1.02); box-shadow: 0 0 0 18px rgba(59, 130, 246, 0); }
          100% { transform: scale(0.98); box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
        }
        .voice-bar {
          width: 3px;
          height: 100%;
          border-radius: 2px;
          animation: voiceBarAnim 0.9s ease-in-out infinite alternate;
        }
        @keyframes voiceBarAnim {
          0% { height: 4px; }
          100% { height: 20px; }
        }
      `}</style>
    </div>
  );
};

export default InterviewerPersonaStage;
