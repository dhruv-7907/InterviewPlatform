import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { evaluationApi } from '../api/evaluationApi';
import Loader from '../components/common/Loader';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  BookOpen,
  ArrowRight,
  Printer,
  ChevronDown,
  ChevronUp,
  User,
  Bot,
  Terminal,
  Calendar,
  Clock,
  Mic,
  Star,
  Sparkles,
  Languages,
  Lightbulb,
} from 'lucide-react';

export const EvaluationPage = () => {
  const [searchParams] = useSearchParams();
  const sessionIdParam = searchParams.get('sessionId');
  const navigate = useNavigate();

  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedQuestions, setExpandedQuestions] = useState({});

  useEffect(() => {
    const fetchEvaluation = async () => {
      try {
        setLoading(true);
        setError(null);

        if (sessionIdParam) {
          const res = await evaluationApi.getBySessionId(sessionIdParam);
          if (res.success && res.data) {
            setEvaluation(res.data);
            return;
          }
        }

        // If no sessionId in URL, fetch latest from history
        const historyRes = await evaluationApi.getHistory();
        if (historyRes.success && historyRes.data && historyRes.data.length > 0) {
          const latest = historyRes.data[0];
          const detailedRes = await evaluationApi.getBySessionId(latest.sessionId);
          if (detailedRes.success && detailedRes.data) {
            setEvaluation(detailedRes.data);
            return;
          }
        }

        setEvaluation(null);
      } catch (err) {
        console.error('Failed to load evaluation:', err);
        setError('No evaluation report found. Please complete an interview session first.');
      } finally {
        setLoading(false);
      }
    };

    fetchEvaluation();
  }, [sessionIdParam]);

  const toggleQuestion = (order) => {
    setExpandedQuestions((prev) => ({
      ...prev,
      [order]: !prev[order],
    }));
  };

  const getScoreColor = (score) => {
    if (score >= 8.5) return 'bg-success';
    if (score >= 7.0) return 'bg-primary';
    if (score >= 5.5) return 'bg-warning';
    return 'bg-danger';
  };

  const getScoreBadgeClass = (score) => {
    if (score >= 8.5) return 'text-success border-success-subtle bg-success bg-opacity-10';
    if (score >= 7.0) return 'text-primary border-primary-subtle bg-primary bg-opacity-10';
    if (score >= 5.5) return 'text-warning-emphasis border-warning-subtle bg-warning bg-opacity-10';
    return 'text-danger border-danger-subtle bg-danger bg-opacity-10';
  };

  const getReadinessLevel = (overall) => {
    if (overall >= 8.5)
      return { label: 'High Readiness (Strong Candidate for 6+ LPA)', color: 'text-success' };
    if (overall >= 7.0)
      return { label: 'Competitive (Targeting 5–6 LPA Offers)', color: 'text-primary' };
    if (overall >= 5.5)
      return { label: 'Developing (Focus on English Fluency & STAR)', color: 'text-warning' };
    return { label: 'Needs Practice (Review Core Fundamentals)', color: 'text-danger' };
  };

  const getConceptBadge = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'correct':
        return { label: 'Concept Correct', cls: 'bg-success bg-opacity-10 text-success border-success-subtle' };
      case 'partial':
        return { label: 'Partially Correct', cls: 'bg-warning bg-opacity-10 text-warning-emphasis border-warning-subtle' };
      case 'incorrect':
        return { label: 'Concept Incorrect', cls: 'bg-danger bg-opacity-10 text-danger border-danger-subtle' };
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="container py-5">
        <Loader message="Loading AI evaluation report & scorecards..." />
      </div>
    );
  }

  if (error || !evaluation) {
    return (
      <div className="container py-5">
        <div className="card shadow-sm border-0 p-5 bg-white text-center">
          <Award size={48} className="text-secondary opacity-50 mx-auto mb-3" />
          <h4 className="fw-bold text-dark">No Evaluation Available</h4>
          <p className="text-secondary max-w-md mx-auto mb-4">
            {error || 'Complete a 25-minute interview practice session to view your AI evaluation scorecard.'}
          </p>
          <div>
            <Link to="/interview" className="btn btn-primary d-inline-flex align-items-center gap-2">
              <Mic size={18} />
              <span>Start Voice Interview</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const readiness = getReadinessLevel(evaluation.overallScore || 7.0);

  return (
    <div className="container-fluid px-4 py-4">
      {/* Header Banner */}
      <div className="card shadow-sm border-0 p-4 bg-white mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="badge bg-primary">{evaluation.sessionType || 'Morning'} Session</span>
              <span className="badge bg-light text-dark border d-flex align-items-center gap-1">
                <Clock size={12} /> {evaluation.durationMinutes || 25} minutes
              </span>
              <span className="badge bg-light text-secondary border d-flex align-items-center gap-1">
                <Calendar size={12} /> {new Date(evaluation.createdAt).toLocaleDateString()}
              </span>
            </div>
            <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
              <Award size={28} className="text-primary" />
              AI Evaluation Report & Scorecard
            </h3>
            <span className={`fw-semibold small ${readiness.color}`}>
              {readiness.label}
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              onClick={() => window.print()}
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
            >
              <Printer size={15} />
              <span>Print Report</span>
            </button>
            <Link to="/interview" className="btn btn-primary btn-sm d-flex align-items-center gap-1">
              <Mic size={15} />
              <span>Practice Next Session</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 6-Dimension Score Cards */}
      <div className="row g-3 mb-4">
        {/* Overall Score */}
        <div className="col-12 col-md-4 col-xl-2">
          <div className="card shadow-sm border-0 p-3 bg-white h-100 text-center">
            <span className="small text-secondary fw-semibold">Overall Score</span>
            <div className="my-2">
              <span className="fs-1 fw-bold text-primary font-monospace">
                {evaluation.overallScore?.toFixed(1) || '7.5'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <div className="progress" style={{ height: '6px' }}>
              <div
                className={`progress-bar ${getScoreColor(evaluation.overallScore || 7.0)}`}
                style={{ width: `${(evaluation.overallScore || 7.0) * 10}%` }}
              />
            </div>
          </div>
        </div>

        {/* Technical Score */}
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="small text-secondary fw-semibold">Technical Knowledge</span>
              <Star size={16} className="text-primary" />
            </div>
            <div className="mb-2">
              <span className="fs-3 fw-bold text-dark font-monospace">
                {evaluation.technicalScore?.toFixed(1) || '8.0'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <div className="progress" style={{ height: '6px' }}>
              <div
                className={`progress-bar ${getScoreColor(evaluation.technicalScore || 8.0)}`}
                style={{ width: `${(evaluation.technicalScore || 8.0) * 10}%` }}
              />
            </div>
            <span className="small text-muted mt-2 d-block">Accuracy & Depth</span>
          </div>
        </div>

        {/* English Grammar */}
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="small text-secondary fw-semibold">English Grammar</span>
              <CheckCircle2 size={16} className="text-success" />
            </div>
            <div className="mb-2">
              <span className="fs-3 fw-bold text-dark font-monospace">
                {evaluation.grammarScore?.toFixed(1) || '7.5'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <div className="progress" style={{ height: '6px' }}>
              <div
                className={`progress-bar ${getScoreColor(evaluation.grammarScore || 7.5)}`}
                style={{ width: `${(evaluation.grammarScore || 7.5) * 10}%` }}
              />
            </div>
            <span className="small text-muted mt-2 d-block">Tenses & Sentence Flow</span>
          </div>
        </div>

        {/* Communication Clarity */}
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="small text-secondary fw-semibold">Communication</span>
              <TrendingUp size={16} className="text-info" />
            </div>
            <div className="mb-2">
              <span className="fs-3 fw-bold text-dark font-monospace">
                {evaluation.communicationScore?.toFixed(1) || '7.5'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <div className="progress" style={{ height: '6px' }}>
              <div
                className={`progress-bar ${getScoreColor(evaluation.communicationScore || 7.5)}`}
                style={{ width: `${(evaluation.communicationScore || 7.5) * 10}%` }}
              />
            </div>
            <span className="small text-muted mt-2 d-block">Clarity & Confidence</span>
          </div>
        </div>

        {/* Answer Structure */}
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="small text-secondary fw-semibold">Answer Structure</span>
              <BookOpen size={16} className="text-warning" />
            </div>
            <div className="mb-2">
              <span className="fs-3 fw-bold text-dark font-monospace">
                {evaluation.answerStructureScore?.toFixed(1) || '7.0'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <div className="progress" style={{ height: '6px' }}>
              <div
                className={`progress-bar ${getScoreColor(evaluation.answerStructureScore || 7.0)}`}
                style={{ width: `${(evaluation.answerStructureScore || 7.0) * 10}%` }}
              />
            </div>
            <span className="small text-muted mt-2 d-block">STAR Framework</span>
          </div>
        </div>

        {/* Practical Knowledge */}
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card shadow-sm border-0 p-3 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="small text-secondary fw-semibold">Practical Skills</span>
              <Terminal size={16} className="text-dark" />
            </div>
            <div className="mb-2">
              <span className="fs-3 fw-bold text-dark font-monospace">
                {evaluation.practicalScore?.toFixed(1) || '8.0'}
              </span>
              <span className="text-muted small">/10</span>
            </div>
            <div className="progress" style={{ height: '6px' }}>
              <div
                className={`progress-bar ${getScoreColor(evaluation.practicalScore || 8.0)}`}
                style={{ width: `${(evaluation.practicalScore || 8.0) * 10}%` }}
              />
            </div>
            <span className="small text-muted mt-2 d-block">Code & Output</span>
          </div>
        </div>
      </div>

      {/* Row: Feedback & Topics Analysis */}
      <div className="row g-4 mb-4">
        {/* AI Summary Feedback */}
        <div className="col-lg-7">
          <div className="card shadow-sm border-0 p-4 bg-white h-100">
            <h5 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
              <Bot size={22} className="text-primary" />
              Interviewer Summary Feedback
            </h5>
            <p className="text-dark lead fs-6 mb-3" style={{ lineHeight: 1.7 }}>
              {evaluation.summaryFeedback}
            </p>
            <div className="p-3 bg-light rounded border small text-secondary">
              <strong className="text-dark d-block mb-1">Coach Tip for Next Session:</strong>
              When explaining technical concepts, begin with a 1-sentence definition, followed by how you used it in a real production scenario, and conclude with the trade-offs or performance considerations.
            </div>
          </div>
        </div>

        {/* Topics Analysis */}
        <div className="col-lg-5">
          <div className="card shadow-sm border-0 p-4 bg-white h-100">
            <h5 className="fw-bold text-dark mb-3">Topic Performance & Action Plan</h5>

            {/* Strong Topics */}
            <div className="mb-3">
              <span className="small fw-semibold text-success d-flex align-items-center gap-1 mb-2">
                <CheckCircle2 size={16} /> Strong Demonstrations:
              </span>
              <div className="d-flex flex-wrap gap-1">
                {evaluation.strongTopics?.length > 0 ? (
                  evaluation.strongTopics.map((topic, i) => (
                    <span key={i} className="badge bg-success bg-opacity-10 text-success border border-success-subtle p-2">
                      {topic}
                    </span>
                  ))
                ) : (
                  <span className="small text-muted">Keep practicing to identify standout strengths.</span>
                )}
              </div>
            </div>

            {/* Weak Topics */}
            <div className="mb-3">
              <span className="small fw-semibold text-danger d-flex align-items-center gap-1 mb-2">
                <AlertTriangle size={16} /> Areas Needing Revision:
              </span>
              <div className="d-flex flex-wrap gap-1">
                {evaluation.weakTopics?.length > 0 ? (
                  evaluation.weakTopics.map((topic, i) => (
                    <span key={i} className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle p-2">
                      {topic}
                    </span>
                  ))
                ) : (
                  <span className="small text-muted">No critical weaknesses detected in this session!</span>
                )}
              </div>
            </div>

            {/* Recommended Action Items */}
            <div>
              <span className="small fw-semibold text-primary d-flex align-items-center gap-1 mb-2">
                <ArrowRight size={16} /> Recommended Focus Topics:
              </span>
              <div className="d-flex flex-column gap-1">
                {evaluation.recommendedTopics?.map((topic, i) => (
                  <div key={i} className="small p-2 bg-light rounded border text-secondary">
                    • {topic}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Personalized English Learning Plan */}
      {evaluation.englishLearningPlan?.length > 0 && (
        <div className="card shadow-sm border-0 p-4 bg-white mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h5 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                <Languages size={22} className="text-primary" />
                What You Need to Learn in English (Based on Your Spoken Answers)
              </h5>
              <p className="text-secondary small mb-0">
                Specific grammar rules and &quot;when to use&quot; tips detected from this interview session.
              </p>
            </div>
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2">
              {evaluation.englishLearningPlan.length} Focus {evaluation.englishLearningPlan.length === 1 ? 'Topic' : 'Topics'}
            </span>
          </div>

          <div className="row g-3">
            {evaluation.englishLearningPlan.map((item, idx) => (
              <div key={idx} className="col-12 col-lg-6">
                <div className="p-3 rounded-3 border bg-light h-100 d-flex flex-column gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-primary">{idx + 1}</span>
                    <h6 className="fw-bold text-dark mb-0">{item.topic}</h6>
                  </div>

                  {item.ruleExplanation && (
                    <p className="small text-dark mb-0">{item.ruleExplanation}</p>
                  )}

                  {item.whenToUse && (
                    <div className="p-2 rounded bg-white border small text-secondary">
                      <strong className="text-primary d-inline-flex align-items-center gap-1 me-1">
                        <Lightbulb size={14} /> When to use:
                      </strong>
                      {item.whenToUse}
                    </div>
                  )}

                  {(item.mistakeExample || item.correctedExample) && (
                    <div className="d-flex flex-column gap-1 mt-auto pt-1 small">
                      {item.mistakeExample && (
                        <div className="p-2 rounded bg-danger bg-opacity-10 border border-danger-subtle text-danger">
                          <strong>You said:</strong> &quot;{item.mistakeExample}&quot;
                        </div>
                      )}
                      {item.correctedExample && (
                        <div className="p-2 rounded bg-success bg-opacity-10 border border-success-subtle text-success">
                          <strong>Say instead:</strong> &quot;{item.correctedExample}&quot;
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question-by-Question Deep Review */}
      <div className="card shadow-sm border-0 p-4 bg-white">
        <h5 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
          <BookOpen size={22} className="text-primary" />
          Question-by-Question Interview Review ({evaluation.questions?.length || 0})
        </h5>

        {evaluation.questions?.length === 0 ? (
          <p className="text-muted small">No question details available for this session.</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {evaluation.questions?.map((q, idx) => {
              const isExpanded = expandedQuestions[q.questionOrder] !== false; // default open
              const conceptBadge = getConceptBadge(q.conceptStatus);
              return (
                <div key={idx} className="card border rounded-3 overflow-hidden">
                  <div
                    className="card-header bg-light d-flex justify-content-between align-items-center p-3"
                    style={{ cursor: 'pointer' }}
                    onClick={() => toggleQuestion(q.questionOrder)}
                  >
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className="badge bg-primary">Q#{q.questionOrder}</span>
                      <span className="badge bg-secondary-subtle text-secondary">{q.category}</span>
                      <span className="badge bg-light text-dark border">{q.difficultyLevel}</span>
                      {conceptBadge && (
                        <span className={`badge border fw-semibold ${conceptBadge.cls}`}>
                          {conceptBadge.label}
                        </span>
                      )}
                      {q.isFollowUp && (
                        <span className="badge bg-warning text-dark">Follow-Up Question</span>
                      )}
                      <span className="fw-semibold text-dark ms-1">
                        {q.questionText}
                      </span>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      {q.technicalScore !== null && q.technicalScore !== undefined && (
                        <span className={`badge border fw-bold ${getScoreBadgeClass(q.technicalScore)}`}>
                          Concept: {q.technicalScore}/10
                        </span>
                      )}
                      {q.communicationScore !== null && q.communicationScore !== undefined && (
                        <span className={`badge border fw-bold ${getScoreBadgeClass(q.communicationScore)}`}>
                          English: {q.communicationScore}/10
                        </span>
                      )}
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="card-body p-4 bg-white">
                      {/* Code Snippet if applicable */}
                      {q.codeSnippet && (
                        <div className="mb-3">
                          <span className="small fw-semibold text-muted d-block mb-1">Code Snippet:</span>
                          <pre className="p-3 bg-dark text-light rounded font-monospace small mb-0">
                            <code>{q.codeSnippet}</code>
                          </pre>
                        </div>
                      )}

                      {/* Candidate Spoken Answer */}
                      <div className="mb-3 p-3 bg-light rounded border">
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <User size={16} className="text-primary" />
                          <strong className="small text-dark">Your Spoken Answer:</strong>
                        </div>
                        <p className="mb-0 text-dark" style={{ whiteSpace: 'pre-line' }}>
                          {q.userAnswer || <span className="text-muted fst-italic">No answer recorded</span>}
                        </p>
                      </div>

                      {/* Concept Verification Against Reference Answer */}
                      {(q.aiFeedback || q.coveredConcepts?.length > 0 || q.missedConcepts?.length > 0) && (
                        <div className="mb-3 p-3 bg-primary bg-opacity-10 rounded border border-primary-subtle">
                          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <Bot size={16} className="text-primary" />
                              <strong className="small text-primary">Concept Check (vs. Reference Answer):</strong>
                            </div>
                            {conceptBadge && (
                              <span className={`badge border ${conceptBadge.cls}`}>{conceptBadge.label}</span>
                            )}
                          </div>
                          {q.aiFeedback && (
                            <p className="mb-2 text-dark small" style={{ whiteSpace: 'pre-line' }}>
                              {q.aiFeedback}
                            </p>
                          )}
                          {(q.coveredConcepts?.length > 0 || q.missedConcepts?.length > 0) && (
                            <div className="row g-2 mt-1">
                              {q.coveredConcepts?.length > 0 && (
                                <div className="col-md-6">
                                  <div className="p-2 rounded bg-white border small">
                                    <strong className="text-success d-block mb-1">Concepts Covered:</strong>
                                    <ul className="mb-0 ps-3 text-dark">
                                      {q.coveredConcepts.map((c, cIdx) => (
                                        <li key={cIdx}>{c}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              )}
                              {q.missedConcepts?.length > 0 && (
                                <div className="col-md-6">
                                  <div className="p-2 rounded bg-white border small">
                                    <strong className="text-warning-emphasis d-block mb-1">Key Points Missed:</strong>
                                    <ul className="mb-0 ps-3 text-dark">
                                      {q.missedConcepts.map((m, mIdx) => (
                                        <li key={mIdx}>{m}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* English Grammar Mistakes & Coaching */}
                      {(q.grammarMistakes?.length > 0 || q.correctedEnglish || q.englishSuggestion) && (
                        <div className="mb-3 p-3 rounded border border-warning-subtle bg-warning bg-opacity-10">
                          <div className="d-flex align-items-center gap-2 mb-2">
                            <Languages size={16} className="text-warning-emphasis" />
                            <strong className="small text-dark">English Mistake Analysis &amp; Better Phrasing:</strong>
                          </div>

                          {q.grammarMistakes?.length > 0 ? (
                            <div className="mb-2 p-2 rounded bg-danger bg-opacity-10 border border-danger-subtle small text-danger">
                              <strong className="d-block mb-1">Mistakes Found in Your English:</strong>
                              <ul className="mb-0 ps-3">
                                {q.grammarMistakes.map((mistake, mIdx) => (
                                  <li key={mIdx}>{mistake}</li>
                                ))}
                              </ul>
                            </div>
                          ) : (
                            <div className="mb-2 small text-success fw-semibold">
                              ✓ No major grammar mistakes detected in this answer.
                            </div>
                          )}

                          {q.englishSuggestion && (
                            <div className="mb-2 p-2 rounded bg-white border small text-dark">
                              <strong className="text-primary d-inline-flex align-items-center gap-1 me-1">
                                <Lightbulb size={14} /> Grammar Rule &amp; Suggestion:
                              </strong>
                              {q.englishSuggestion}
                            </div>
                          )}

                          {q.correctedEnglish && (
                            <div className="p-2 rounded bg-success bg-opacity-10 border border-success-subtle small text-dark">
                              <strong className="text-success d-inline-flex align-items-center gap-1 me-1">
                                <Sparkles size={14} /> Better Way to Say It in an Interview:
                              </strong>
                              <span className="fst-italic">&quot;{q.correctedEnglish}&quot;</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Ideal Answer / Key Concepts */}
                      {q.idealAnswer && (
                        <div className="p-3 bg-success bg-opacity-10 rounded border border-success-subtle">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <CheckCircle2 size={16} className="text-success" />
                            <strong className="small text-success">Uploaded Reference / Ideal Answer:</strong>
                          </div>
                          <p className="mb-0 text-dark small" style={{ whiteSpace: 'pre-line' }}>
                            {q.idealAnswer}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
export default EvaluationPage;
