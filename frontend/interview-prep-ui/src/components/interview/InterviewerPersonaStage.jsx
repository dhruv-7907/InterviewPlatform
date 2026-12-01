import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  RefreshCw,
  Mic,
  MicOff,
  User,
  Radio,
  Sparkles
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
  onSelectPersona,
  isSpeaking = false,
  isListening = false,
  isSubmitting = false,
  onStopSpeaking,
  voices = [],
  selectedVoice,
  onSelectVoice
}) => {
  const [avatarSrc, setAvatarSrc] = useState(persona.avatar);
  const [isCameraActive, setIsCameraActive] = useState(true);

  // Sync image when persona changes
  React.useEffect(() => {
    setAvatarSrc(persona.avatar);
  }, [persona]);

  return (
    <div className="card shadow-lg border-0 overflow-hidden bg-dark text-white position-relative" style={{ borderRadius: '16px' }}>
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
        </div>
      </div>

      {/* Main Video Stage / Conference Area */}
      <div
        className="d-flex flex-column align-items-center justify-content-center position-relative py-5 px-3"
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
              onError={() => setAvatarSrc(persona.fallbackAvatar)}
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
