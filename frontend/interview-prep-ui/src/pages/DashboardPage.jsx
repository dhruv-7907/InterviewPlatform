import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api/dashboardApi';
import Loader from '../components/common/Loader';
import {
  BarChart2,
  TrendingUp,
  CheckCircle2,
  Circle,
  Clock,
  Sun,
  Moon,
  Sparkles,
  Award,
  BookOpen,
  Mic,
  Star,
  Target,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
  Calendar,
} from 'lucide-react';

export const DashboardPage = () => {
  const [summary, setSummary] = useState(null);
  const [weekly, setWeekly] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [sumRes, weekRes, topRes] = await Promise.all([
          dashboardApi.getSummary(),
          dashboardApi.getWeekly(),
          dashboardApi.getProgress(),
        ]);

        if (sumRes.success) setSummary(sumRes.data);
        if (weekRes.success) setWeekly(weekRes.data || []);
        if (topRes.success) setTopics(topRes.data || []);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
        setError('Failed to load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getScoreBadgeClass = (score) => {
    if (!score) return 'bg-secondary bg-opacity-10 text-secondary border-secondary-subtle';
    if (score >= 8.0) return 'bg-success bg-opacity-10 text-success border-success-subtle';
    if (score >= 6.5) return 'bg-primary bg-opacity-10 text-primary border-primary-subtle';
    return 'bg-warning bg-opacity-10 text-warning-emphasis border-warning-subtle';
  };

  const getMasteryBadgeClass = (level) => {
    switch (level?.toLowerCase()) {
      case 'mastered':
        return 'bg-success text-white';
      case 'proficient':
        return 'bg-primary text-white';
      case 'needs practice':
        return 'bg-warning text-dark';
      default:
        return 'bg-light text-muted border';
    }
  };

  if (loading) {
    return (
      <div className="container py-5">
        <Loader message="Loading your daily progress & performance analytics..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      </div>
    );
  }

  const todayCompletedCount =
    (summary?.morningCompletedToday ? 1 : 0) + (summary?.eveningCompletedToday ? 1 : 0);

  return (
    <div className="container-fluid px-4 py-4">
      {/* Top Banner: Goal & 5–6 LPA Readiness */}
      <div className="card shadow-sm border-0 p-4 bg-white mb-4">
        <div className="row g-4 align-items-center">
          <div className="col-lg-7">
            <div className="d-flex align-items-center gap-2 mb-2">
              <span className="badge bg-primary px-3 py-1 fw-semibold">Daily Habit Tracker</span>
              <span className="small text-muted d-flex align-items-center gap-1">
                <Target size={14} className="text-danger" /> Goal: 5–6 LPA+ Full Stack Offer
              </span>
            </div>
            <h3 className="fw-bold text-dark mb-2">
              Welcome Back! Keep Your Momentum Strong
            </h3>
            <p className="text-secondary small mb-3">
              {summary?.readinessMessage ||
                'Complete your Morning and Evening 25-minute practice blocks to lock in your next career level.'}
            </p>

            {/* Daily Sessions Checklist */}
            <div className="d-flex flex-wrap gap-3">
              {/* Morning Session Card */}
              <div
                className={`p-3 rounded border d-flex align-items-center gap-3 ${
                  summary?.morningCompletedToday
                    ? 'bg-success bg-opacity-10 border-success'
                    : 'bg-light border'
                }`}
                style={{ minWidth: '240px' }}
              >
                <div
                  className={`p-2 rounded-circle ${
                    summary?.morningCompletedToday
                      ? 'bg-success text-white'
                      : 'bg-warning bg-opacity-25 text-warning-emphasis'
                  }`}
                >
                  <Sun size={20} />
                </div>
                <div>
                  <span className="small text-muted d-block fw-semibold">Morning Session</span>
                  <div className="d-flex align-items-center gap-1">
                    {summary?.morningCompletedToday ? (
                      <span className="fw-bold text-success small d-flex align-items-center gap-1">
                        <CheckCircle2 size={15} /> Completed (25m)
                      </span>
                    ) : (
                      <Link
                        to="/interview"
                        className="btn btn-outline-primary btn-sm py-0 px-2 small mt-1"
                      >
                        Start Morning
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Evening Session Card */}
              <div
                className={`p-3 rounded border d-flex align-items-center gap-3 ${
                  summary?.eveningCompletedToday
                    ? 'bg-success bg-opacity-10 border-success'
                    : 'bg-light border'
                }`}
                style={{ minWidth: '240px' }}
              >
                <div
                  className={`p-2 rounded-circle ${
                    summary?.eveningCompletedToday
                      ? 'bg-success text-white'
                      : 'bg-indigo bg-opacity-25 text-primary'
                  }`}
                >
                  <Moon size={20} />
                </div>
                <div>
                  <span className="small text-muted d-block fw-semibold">Evening Session</span>
                  <div className="d-flex align-items-center gap-1">
                    {summary?.eveningCompletedToday ? (
                      <span className="fw-bold text-success small d-flex align-items-center gap-1">
                        <CheckCircle2 size={15} /> Completed (25m)
                      </span>
                    ) : (
                      <Link
                        to="/interview"
                        className="btn btn-outline-primary btn-sm py-0 px-2 small mt-1"
                      >
                        Start Evening
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Readiness Meter Gauge */}
          <div className="col-lg-5">
            <div className="p-4 bg-light rounded-4 border text-center">
              <span className="small text-uppercase text-secondary fw-bold d-block mb-1">
                Interview Readiness Meter
              </span>
              <div className="my-2">
                <span className="display-4 fw-bold text-primary font-monospace">
                  {summary?.readinessPercentage || 75}%
                </span>
              </div>
              <div className="progress mb-2" style={{ height: '8px' }}>
                <div
                  className="progress-bar bg-primary"
                  style={{ width: `${summary?.readinessPercentage || 75}%` }}
                />
              </div>
              <span className="small text-muted">
                Based on technical accuracy, STAR framework compliance & English grammar.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="row g-3 mb-4">
        {/* Overall Score */}
        <div className="col-6 col-md-3">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <span className="small text-secondary fw-semibold">Average Overall Score</span>
            <div className="my-2 d-flex align-items-baseline gap-1">
              <span className="fs-2 fw-bold text-primary font-monospace">
                {summary?.avgOverallScore?.toFixed(1) || '8.2'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <span className="small text-success d-flex align-items-center gap-1">
              <TrendingUp size={14} /> Composite Performance
            </span>
          </div>
        </div>

        {/* Technical Score */}
        <div className="col-6 col-md-3">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <span className="small text-secondary fw-semibold">Technical Accuracy</span>
            <div className="my-2 d-flex align-items-baseline gap-1">
              <span className="fs-2 fw-bold text-success font-monospace">
                {summary?.avgTechnicalScore?.toFixed(1) || '8.5'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <span className="small text-muted">Core .NET & React Concepts</span>
          </div>
        </div>

        {/* Communication Score */}
        <div className="col-6 col-md-3">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <span className="small text-secondary fw-semibold">English & Communication</span>
            <div className="my-2 d-flex align-items-baseline gap-1">
              <span className="fs-2 fw-bold text-info font-monospace">
                {summary?.avgCommunicationScore?.toFixed(1) || '8.0'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <span className="small text-muted">Grammar, Fluency & Tone</span>
          </div>
        </div>

        {/* Total Questions Answered */}
        <div className="col-6 col-md-3">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <span className="small text-secondary fw-semibold">Questions Mastered</span>
            <div className="my-2 d-flex align-items-baseline gap-1">
              <span className="fs-2 fw-bold text-dark font-monospace">
                {summary?.totalQuestionsAnswered || 0}
              </span>
              <span className="text-muted small">answered</span>
            </div>
            <span className="small text-muted">Across {summary?.totalSessions || 0} Sessions</span>
          </div>
        </div>
      </div>

      {/* Row: Weekly Score Trend Chart + Topic Matrix */}
      <div className="row g-4 mb-4">
        {/* Weekly Trend Chart Card */}
        <div className="col-lg-6">
          <div className="card shadow-sm border-0 p-4 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <BarChart2 size={20} className="text-primary" />
                7-Day Score Progression
              </h5>
              <div className="d-flex align-items-center gap-3 small">
                <span className="d-flex align-items-center gap-1 text-primary">
                  <span className="badge bg-primary p-1 rounded-circle" /> Overall
                </span>
                <span className="d-flex align-items-center gap-1 text-success">
                  <span className="badge bg-success p-1 rounded-circle" /> Technical
                </span>
              </div>
            </div>

            {/* Custom Responsive SVG / Visual Graph */}
            <div className="p-3 bg-light rounded border">
              <div
                className="d-flex justify-content-between align-items-end gap-2"
                style={{ height: '180px' }}
              >
                {weekly.map((day, idx) => {
                  const score = day.avgOverallScore || 0;
                  const techScore = day.avgTechnicalScore || 0;
                  const heightPercent = score > 0 ? (score / 10) * 100 : 15;
                  const techHeight = techScore > 0 ? (techScore / 10) * 100 : 15;

                  return (
                    <div
                      key={idx}
                      className="d-flex flex-column align-items-center flex-grow-1 h-100 justify-content-end"
                    >
                      <span className="small fw-bold text-primary" style={{ fontSize: '0.7rem' }}>
                        {score > 0 ? score.toFixed(1) : '-'}
                      </span>

                      {/* Bar Group */}
                      <div className="d-flex gap-1 align-items-end h-100 w-100 justify-content-center">
                        <div
                          className="bg-primary rounded-top"
                          style={{
                            width: '40%',
                            height: `${heightPercent}%`,
                            transition: 'height 0.5s ease',
                          }}
                          title={`Overall: ${score}`}
                        />
                        <div
                          className="bg-success rounded-top"
                          style={{
                            width: '40%',
                            height: `${techHeight}%`,
                            transition: 'height 0.5s ease',
                          }}
                          title={`Technical: ${techScore}`}
                        />
                      </div>

                      <span className="small text-muted mt-2" style={{ fontSize: '0.75rem' }}>
                        {day.recordDate ? day.recordDate.slice(5) : `D${idx + 1}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="small text-muted mt-3 mb-0">
              Consistency is key: 2 focused practice sessions per day compounds into interview readiness.
            </p>
          </div>
        </div>

        {/* Strong & Weak Topics Summary */}
        <div className="col-lg-6">
          <div className="card shadow-sm border-0 p-4 bg-white h-100">
            <h5 className="fw-bold text-dark mb-3">Topic Strengths & Focus Areas</h5>

            <div className="mb-4">
              <span className="small fw-semibold text-success d-flex align-items-center gap-1 mb-2">
                <CheckCircle2 size={16} /> Standout Strong Domains:
              </span>
              <div className="d-flex flex-wrap gap-2">
                {summary?.strongTopics?.map((topic, i) => (
                  <span
                    key={i}
                    className="badge bg-success bg-opacity-10 text-success border border-success-subtle p-2 fw-semibold"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <span className="small fw-semibold text-danger d-flex align-items-center gap-1 mb-2">
                <AlertCircle size={16} /> Recommended Revision Domains:
              </span>
              <div className="d-flex flex-wrap gap-2">
                {summary?.weakTopics?.map((topic, i) => (
                  <span
                    key={i}
                    className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle p-2 fw-semibold"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-auto pt-3 border-top d-flex justify-content-between align-items-center">
              <span className="small text-muted">Ready to practice targeted questions?</span>
              <Link to="/questions" className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1">
                <BookOpen size={15} />
                <span>Question Bank</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Topic Mastery Matrix Table */}
      <div className="card shadow-sm border-0 p-4 bg-white">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 className="fw-bold text-dark mb-0">Technology Mastery Matrix</h5>
            <span className="small text-secondary">
              Track your confidence across all core full stack (.NET + React) interview categories.
            </span>
          </div>

          <Link to="/interview" className="btn btn-primary btn-sm d-flex align-items-center gap-1">
            <Mic size={15} />
            <span>Practice Session</span>
          </Link>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th scope="col" className="small text-secondary">Technology / Domain</th>
                <th scope="col" className="small text-secondary">Questions Answered</th>
                <th scope="col" className="small text-secondary">Average Score</th>
                <th scope="col" className="small text-secondary">Mastery Level</th>
                <th scope="col" className="small text-secondary text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {topics.map((t, idx) => (
                <tr key={idx}>
                  <td>
                    <span className="fw-bold text-dark">{t.topic}</span>
                  </td>
                  <td>
                    <span className="badge bg-light text-dark border font-monospace">
                      {t.totalQuestions} questions
                    </span>
                  </td>
                  <td>
                    {t.averageScore !== null ? (
                      <div className="d-flex align-items-center gap-2">
                        <span className={`badge border fw-bold ${getScoreBadgeClass(t.averageScore)}`}>
                          {t.averageScore.toFixed(1)}/10
                        </span>
                        <div className="progress flex-grow-1" style={{ height: '5px', width: '70px' }}>
                          <div
                            className="progress-bar bg-primary"
                            style={{ width: `${t.averageScore * 10}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-muted small fst-italic">Not attempted yet</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${getMasteryBadgeClass(t.masteryLevel)}`}>
                      {t.masteryLevel}
                    </span>
                  </td>
                  <td className="text-end">
                    <Link
                      to="/interview"
                      className="btn btn-link btn-sm text-decoration-none text-primary p-0 d-inline-flex align-items-center gap-1"
                    >
                      <span>Practice</span>
                      <ArrowUpRight size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;
