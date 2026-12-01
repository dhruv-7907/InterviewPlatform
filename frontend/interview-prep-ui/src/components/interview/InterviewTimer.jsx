import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

/**
 * 25-minute interview countdown timer.
 * Follows daily interview rule:
 * - First 20 mins: Theory questions
 * - Last 5 mins: Practical / output questions
 */
export const InterviewTimer = ({ initialMinutes = 25, onTimeUp, isRunning = true, onTick }) => {
  const [secondsLeft, setSecondsLeft] = useState(initialMinutes * 60);

  useEffect(() => {
    if (onTick) {
      onTick(secondsLeft);
    }
  }, [secondsLeft, onTick]);

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (onTimeUp) onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, onTimeUp]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const totalSeconds = initialMinutes * 60;
  const progressPercent = ((totalSeconds - secondsLeft) / totalSeconds) * 100;

  // Practical phase is triggered during the final 5 minutes
  const isPracticalPhase = secondsLeft <= 5 * 60 && secondsLeft > 0;
  const isCritical = secondsLeft <= 2 * 60;

  const formatTime = (min, sec) => `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;

  return (
    <div className="card shadow-sm border-0 p-3 bg-light">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <div className="d-flex align-items-center gap-2">
          <Clock size={18} className={isCritical ? 'text-danger' : 'text-primary'} />
          <span className="fw-bold small text-uppercase text-secondary">Session Time Remaining</span>
        </div>
        <div className="d-flex align-items-center gap-2">
          {isPracticalPhase && (
            <span className="badge bg-warning text-dark d-flex align-items-center gap-1">
              <AlertTriangle size={14} /> Practical Phase (Last 5m)
            </span>
          )}
          <span className={`fs-5 fw-bold font-monospace ${isCritical ? 'text-danger' : 'text-dark'}`}>
            {formatTime(minutes, seconds)}
          </span>
        </div>
      </div>

      <div className="progress" style={{ height: '6px' }}>
        <div
          className={`progress-bar ${isCritical ? 'bg-danger' : isPracticalPhase ? 'bg-warning' : 'bg-primary'}`}
          role="progressbar"
          style={{ width: `${progressPercent}%`, transition: 'width 1s linear' }}
          aria-valuenow={progressPercent}
          aria-valuemin="0"
          aria-valuemax="100"
        />
      </div>
    </div>
  );
};
export default InterviewTimer;
