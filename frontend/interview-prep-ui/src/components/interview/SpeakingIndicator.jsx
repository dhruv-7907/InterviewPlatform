import React from 'react';
import { Volume2, VolumeX, MicOff } from 'lucide-react';

export const SpeakingIndicator = ({
  isSpeaking,
  onStopSpeaking,
  voices = [],
  selectedVoice,
  onSelectVoice,
}) => {
  if (!isSpeaking) {
    return (
      <div className="d-flex align-items-center justify-content-between p-2 px-3 bg-white rounded border">
        <div className="d-flex align-items-center gap-2 text-muted small">
          <Volume2 size={16} />
          <span>AI Interviewer is idle. Press mic to answer.</span>
        </div>
        {voices.length > 0 && (
          <select
            className="form-select form-select-sm w-auto"
            style={{ fontSize: '0.8rem' }}
            value={selectedVoice?.name || ''}
            onChange={(e) => {
              const voice = voices.find((v) => v.name === e.target.value);
              if (voice && onSelectVoice) onSelectVoice(voice);
            }}
          >
            {voices
              .filter((v) => v.lang.startsWith('en'))
              .map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name.slice(0, 28)}
                </option>
              ))}
          </select>
        )}
      </div>
    );
  }

  return (
    <div className="d-flex align-items-center justify-content-between p-2 px-3 bg-primary bg-opacity-10 rounded border border-primary">
      <div className="d-flex align-items-center gap-3">
        {/* Animated Sound Wave Bars */}
        <div className="d-flex align-items-end gap-1" style={{ height: '24px' }}>
          <div className="wave-bar bg-primary" style={{ animationDelay: '0s' }} />
          <div className="wave-bar bg-primary" style={{ animationDelay: '0.2s' }} />
          <div className="wave-bar bg-primary" style={{ animationDelay: '0.4s' }} />
          <div className="wave-bar bg-primary" style={{ animationDelay: '0.1s' }} />
          <div className="wave-bar bg-primary" style={{ animationDelay: '0.3s' }} />
        </div>
        <span className="fw-semibold text-primary small">AI Interviewer is speaking...</span>
      </div>

      <button
        onClick={onStopSpeaking}
        className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
        title="Skip audio speech"
      >
        <VolumeX size={15} />
        <span className="small">Mute / Skip Voice</span>
      </button>

      <style>{`
        .wave-bar {
          width: 4px;
          height: 100%;
          border-radius: 2px;
          animation: wave 1s ease-in-out infinite alternate;
        }
        @keyframes wave {
          0% { height: 4px; }
          100% { height: 22px; }
        }
      `}</style>
    </div>
  );
};
export default SpeakingIndicator;
