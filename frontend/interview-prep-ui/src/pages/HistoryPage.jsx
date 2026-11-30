import React, { useEffect, useState } from 'react';
import { interviewApi } from '../api/interviewApi';
import { Clock, Calendar, CheckCircle, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    interviewApi
      .getHistory()
      .then((res) => {
        if (res.success && res.data) {
          setHistory(res.data);
        }
      })
      .catch((err) => console.error('Failed to load history:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container py-4">
      <div className="card shadow-sm border-0 p-4 bg-white mb-4">
        <h4 className="fw-bold text-dark d-flex align-items-center gap-2 mb-1">
          <Clock size={22} className="text-primary" />
          Past Interview Sessions
        </h4>
        <p className="text-secondary small mb-0">Your daily morning and evening practice history.</p>
      </div>

      {loading ? (
        <div className="text-center py-5 text-muted">Loading past sessions...</div>
      ) : history.length === 0 ? (
        <div className="card shadow-sm border-0 p-5 bg-white text-center">
          <Clock size={40} className="text-muted mx-auto mb-2 opacity-50" />
          <h5 className="fw-bold text-dark">No sessions recorded yet</h5>
          <p className="text-secondary small">Start your first 25-minute interview to see your history.</p>
          <div>
            <Link to="/interview" className="btn btn-primary btn-sm">
              Start Practice Session
            </Link>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {history.map((session) => (
            <div key={session.sessionId} className="col-12">
              <div className="card shadow-sm border-0 p-3 bg-white d-flex flex-row justify-content-between align-items-center">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="badge bg-primary">{session.sessionType} Session</span>
                    <span className="badge bg-secondary-subtle text-secondary">{session.category || 'All Topics'}</span>
                    <span className="badge bg-success-subtle text-success">{session.status}</span>
                  </div>
                  <div className="small text-muted d-flex align-items-center gap-2">
                    <Calendar size={14} />
                    <span>{new Date(session.startTime).toLocaleString()}</span>
                    {session.durationMinutes && <span>• {session.durationMinutes} mins</span>}
                  </div>
                </div>

                <Link to="/interview" className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1">
                  <span>Practice Again</span>
                  <ChevronRight size={16} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default HistoryPage;
