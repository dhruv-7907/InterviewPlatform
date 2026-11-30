import React, { useState, useEffect, useCallback } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useSignalR } from '../hooks/useSignalR';
import { interviewApi } from '../api/interviewApi';
import InterviewTimer from '../components/interview/InterviewTimer';
import SpeakingIndicator from '../components/interview/SpeakingIndicator';
import VoiceRecorder from '../components/interview/VoiceRecorder';
import TranscriptPanel from '../components/interview/TranscriptPanel';
import {
  Play,
  Square,
  Sparkles,
  Volume2,
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  Code,
  Flame,
  Clock,
  Terminal,
} from 'lucide-react';

const CATEGORIES = [
  'All Categories',
  'CSharp',
  'OOPs',
  'ASPNETCore',
  'WebAPI',
  'SQLServer',
  'EntityFrameworkCore',
  'LINQ',
  'ReactJS',
  'JavaScript',
  'HTMLCSS',
  'Authentication',
  'JWT',
  'HRCommunication',
];

export const InterviewPage = () => {
  // Session State
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [currentSessionQuestionId, setCurrentSessionQuestionId] = useState(null);
  const [sessionType, setSessionType] = useState('Morning');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');

  // Active Question Engine State
  const [currentQuestion, setCurrentQuestion] = useState({
    text: '',
    category: '',
    difficultyLevel: 'Easy',
    questionType: 'Theory',
    codeSnippet: null,
    expectedOutput: null,
    isFollowUp: false,
    order: 1,
    isPracticalPhase: false,
  });

  // Messages & UI State
  const [messages, setMessages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [finalEvaluation, setFinalEvaluation] = useState(null);
  const [apiError, setApiError] = useState(null);

  // 1. Browser Speech Synthesis (Free Voice Output)
  const {
    isSpeaking,
    voices,
    selectedVoice,
    setSelectedVoice,
    speak,
    stop: stopSpeaking,
  } = useSpeechSynthesis();

  // 2. Browser Speech Recognition (Free Mic Input)
  const {
    isListening,
    transcript,
    interimTranscript,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
    setTranscript,
  } = useSpeechRecognition({ lang: 'en-US', continuous: true, interimResults: true });

  // 3. Real-time SignalR Hub Integration
  const handleSignalRMessage = useCallback((speaker, text) => {
    console.log('[SignalR Live Message]', speaker, text);
  }, []);

  const signalREventHandlers = {
    onQuestionAsked: (data) => {
      console.log('[SignalR QuestionAsked]', data);
    },
    onAnswerEvaluated: (data) => {
      console.log('[SignalR AnswerEvaluated]', data);
    },
    onSessionEnded: (evalData) => {
      setFinalEvaluation(evalData);
      setSessionActive(false);
      setSessionCompleted(true);
    },
  };

  const { isConnected: signalRConnected, sendTranscript } = useSignalR(
    sessionId,
    handleSignalRMessage,
    signalREventHandlers
  );

  // Auto-speak question when question changes
  const speakQuestion = useCallback(
    (text) => {
      if (!text) return;
      stopListening();
      speak(text, {
        rate: 1.0,
        pitch: 1.0,
      });
    },
    [speak, stopListening]
  );

  // Start Session Handler
  const handleStartSession = async () => {
    try {
      setApiError(null);
      setSessionCompleted(false);
      setFinalEvaluation(null);
      setMessages([]);

      const categoryParam = selectedCategory === 'All Categories' ? null : selectedCategory;
      const response = await interviewApi.startSession(sessionType, categoryParam);

      if (response.success && response.data) {
        const data = response.data;
        setSessionId(data.sessionId);
        setCurrentSessionQuestionId(data.sessionQuestionId);

        setCurrentQuestion({
          text: data.firstQuestion,
          category: data.category || selectedCategory,
          difficultyLevel: data.difficultyLevel || 'Easy',
          questionType: data.questionType || 'Theory',
          codeSnippet: data.codeSnippet,
          expectedOutput: data.expectedOutput,
          isFollowUp: false,
          order: 1,
          isPracticalPhase: false,
        });

        setSessionActive(true);

        const initialMsg = {
          speaker: 'AI',
          title: `Question #1 (${data.category || selectedCategory})`,
          text: data.firstQuestion,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages([initialMsg]);

        sendTranscript('AI', data.firstQuestion);
        speakQuestion(data.firstQuestion);
      }
    } catch (err) {
      console.error('Failed to start interview session:', err);
      setApiError(err.response?.data?.message || err.message || 'Failed to start interview.');
    }
  };

  // Submit Voice Answer Handler
  const handleSubmitAnswer = async (answerText) => {
    if (!answerText.trim() || !sessionId || !currentSessionQuestionId) return;

    try {
      setIsSubmitting(true);
      setApiError(null);
      stopListening();

      // 1. Add Candidate's spoken response to timeline
      const candidateMsg = {
        speaker: 'Candidate',
        text: answerText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, candidateMsg]);
      resetTranscript();

      // 2. Broadcast via SignalR
      sendTranscript('Candidate', answerText);

      // 3. Submit to backend API
      const res = await interviewApi.submitAnswer(sessionId, currentSessionQuestionId, answerText);

      if (res.success && res.data) {
        const aiData = res.data;

        // 4. Update timeline with AI evaluation feedback
        const feedbackMsg = {
          speaker: 'AI',
          title: aiData.isFollowUp ? 'Follow-Up Question' : `Evaluation & Next Question`,
          text: aiData.nextQuestion,
          feedback: {
            technicalScore: aiData.technicalScore,
            communicationScore: aiData.communicationScore,
            correctedEnglish: aiData.correctedEnglish,
            technicalFeedback: aiData.technicalFeedback,
          },
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, feedbackMsg]);

        // 5. Broadcast next question via SignalR
        sendTranscript('AI', aiData.nextQuestion);

        if (aiData.sessionComplete) {
          handleEndSession();
        } else {
          setCurrentSessionQuestionId(aiData.nextSessionQuestionId);
          setCurrentQuestion({
            text: aiData.nextQuestion,
            category: aiData.category || currentQuestion.category,
            difficultyLevel: aiData.difficultyLevel || currentQuestion.difficultyLevel,
            questionType: aiData.questionType || 'Theory',
            codeSnippet: aiData.codeSnippet,
            expectedOutput: aiData.expectedOutput,
            isFollowUp: aiData.isFollowUp,
            order: aiData.questionOrder || currentQuestion.order + 1,
            isPracticalPhase: aiData.isPracticalPhase,
          });

          // Speak next question aloud
          speakQuestion(aiData.nextQuestion);
        }
      }
    } catch (err) {
      console.error('Error submitting answer:', err);
      setApiError(err.response?.data?.message || err.message || 'Error evaluating answer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // End Session Handler
  const handleEndSession = async () => {
    if (!sessionId) return;
    try {
      stopSpeaking();
      stopListening();
      const res = await interviewApi.endSession(sessionId);
      if (res.success && res.data) {
        setFinalEvaluation(res.data);
      }
    } catch (err) {
      console.error('Failed to end interview session:', err);
    } finally {
      setSessionActive(false);
      setSessionCompleted(true);
    }
  };

  const getDifficultyBadge = (level) => {
    switch (level?.toLowerCase()) {
      case 'easy':
        return 'bg-success text-white';
      case 'medium':
        return 'bg-warning text-dark';
      case 'hard':
        return 'bg-danger text-white';
      default:
        return 'bg-secondary text-white';
    }
  };

  return (
    <div className="container-fluid px-4 py-4">
      {/* Top Header Bar */}
      <div className="card shadow-sm border-0 mb-4 bg-white">
        <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3 py-3">
          <div>
            <h4 className="fw-bold mb-1 text-primary d-flex align-items-center gap-2">
              <Sparkles size={24} />
              AI Voice Interview Engine
            </h4>
            <p className="text-secondary small mb-0">
              Rules: 20m Theory + 5m Practical • Adaptive Difficulty • No Hints • Follow-Ups on Incomplete Answers
            </p>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {!sessionActive ? (
              <>
                <select
                  className="form-select form-select-sm w-auto"
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value)}
                >
                  <option value="Morning">Morning Session (20m Theory + 5m Practical)</option>
                  <option value="Evening">Evening Session (20m Theory + 5m Practical)</option>
                </select>

                <select
                  className="form-select form-select-sm w-auto"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <button
                  onClick={handleStartSession}
                  className="btn btn-primary d-flex align-items-center gap-2 px-4 fw-semibold shadow-sm"
                >
                  <Play size={18} />
                  <span>Start 25-Min Interview</span>
                </button>
              </>
            ) : (
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-light text-dark border px-3 py-2 small d-flex align-items-center gap-1">
                  <Flame size={14} className="text-danger" />
                  <span>{sessionType} Practice Active</span>
                </span>
                <button
                  onClick={handleEndSession}
                  className="btn btn-danger d-flex align-items-center gap-2 px-3 fw-semibold shadow-sm"
                >
                  <Square size={16} />
                  <span>End Interview</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {apiError && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          <strong>Error:</strong> {apiError}
          <button type="button" className="btn-close" onClick={() => setApiError(null)} />
        </div>
      )}

      {/* Main Grid */}
      {sessionActive ? (
        <div className="row g-4">
          {/* Left Column: Timer, Active Question, Voice Controls & Mic */}
          <div className="col-lg-6 d-flex flex-column gap-3">
            {/* 25-Minute Countdown Timer */}
            <InterviewTimer
              initialMinutes={25}
              onTimeUp={handleEndSession}
              isRunning={sessionActive}
            />

            {/* Phase Banner */}
            <div
              className={`p-2 px-3 rounded border small d-flex align-items-center justify-content-between ${
                currentQuestion.isPracticalPhase
                  ? 'bg-warning bg-opacity-25 border-warning text-dark'
                  : 'bg-primary bg-opacity-10 border-primary text-primary'
              }`}
            >
              <span className="fw-bold">
                {currentQuestion.isPracticalPhase
                  ? '⚡ Phase 2: Practical & Output Questions (Last 5m)'
                  : '📘 Phase 1: Core Theory & Architecture (20m)'}
              </span>
              <span className="badge bg-white text-dark border">
                {currentQuestion.questionType}
              </span>
            </div>

            {/* Current Question Card with Engine Badges & Code Snippets */}
            <div className="card shadow-sm border-0 p-4 bg-white">
              {/* Follow-up Banner if active */}
              {currentQuestion.isFollowUp && (
                <div className="alert alert-warning py-2 px-3 mb-3 small d-flex align-items-center gap-2">
                  <HelpCircle size={16} className="text-warning flex-shrink-0" />
                  <div>
                    <strong>Follow-Up Question:</strong> The interviewer is probing for deeper elaboration on your previous answer.
                  </div>
                </div>
              )}

              <div className="d-flex justify-content-between align-items-center mb-2">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="badge bg-primary">Question #{currentQuestion.order}</span>
                  <span className="badge bg-secondary-subtle text-secondary">{currentQuestion.category}</span>
                  <span className={`badge ${getDifficultyBadge(currentQuestion.difficultyLevel)}`}>
                    {currentQuestion.difficultyLevel} Difficulty
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => speakQuestion(currentQuestion.text)}
                  className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                  title="Repeat Question via Voice"
                >
                  <Volume2 size={16} />
                  <span className="small">Repeat</span>
                </button>
              </div>

              <h5 className="fw-bold text-dark mt-2 mb-3" style={{ lineHeight: 1.5 }}>
                {currentQuestion.text || 'Loading next question...'}
              </h5>

              {/* Code Snippet for Practical Questions */}
              {currentQuestion.codeSnippet && (
                <div className="mt-2 mb-3">
                  <div className="d-flex align-items-center gap-1 text-muted small mb-1">
                    <Terminal size={14} />
                    <span>Analyze the code snippet below:</span>
                  </div>
                  <pre
                    className="p-3 rounded bg-dark text-light small mb-0 font-monospace"
                    style={{ maxHeight: '180px', overflowY: 'auto' }}
                  >
                    <code>{currentQuestion.codeSnippet}</code>
                  </pre>
                </div>
              )}

              <div className="d-flex align-items-center gap-1 text-muted small">
                <ShieldCheck size={14} className="text-secondary" />
                <span>Strict Mode: Hints are disabled until you complete your answer.</span>
              </div>
            </div>

            {/* AI Speaking Indicator & Audio Controls */}
            <SpeakingIndicator
              isSpeaking={isSpeaking}
              onStopSpeaking={stopSpeaking}
              voices={voices}
              selectedVoice={selectedVoice}
              onSelectVoice={setSelectedVoice}
            />

            {/* Mic Voice Recorder & Live Speech Transcript */}
            <VoiceRecorder
              isListening={isListening}
              transcript={transcript}
              interimTranscript={interimTranscript}
              onStartListening={startListening}
              onStopListening={stopListening}
              onSubmitAnswer={handleSubmitAnswer}
              onResetTranscript={resetTranscript}
              onChangeTranscript={setTranscript}
              isSubmitting={isSubmitting}
              errorMessage={speechError}
            />
          </div>

          {/* Right Column: Live Transcript Panel */}
          <div className="col-lg-6">
            <TranscriptPanel
              messages={messages}
              signalRConnected={signalRConnected}
              isAIThinking={isSubmitting}
            />
          </div>
        </div>
      ) : sessionCompleted && finalEvaluation ? (
        /* Evaluation Summary on Completion */
        <div className="card shadow border-0 p-5 bg-white text-center">
          <div className="mb-3">
            <CheckCircle size={60} className="text-success" />
          </div>
          <h3 className="fw-bold text-dark">Interview Session Completed!</h3>
          <p className="text-secondary">Here is your automated evaluation score breakdown:</p>

          <div className="row g-3 justify-content-center my-4">
            <div className="col-6 col-md-3">
              <div className="p-3 bg-light rounded border">
                <span className="small text-muted d-block">Overall Score</span>
                <span className="fs-3 fw-bold text-primary">{finalEvaluation.overallScore || '8.0'}/10</span>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="p-3 bg-light rounded border">
                <span className="small text-muted d-block">Technical</span>
                <span className="fs-3 fw-bold text-success">{finalEvaluation.technicalScore || '8.5'}/10</span>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="p-3 bg-light rounded border">
                <span className="small text-muted d-block">Grammar / Comm</span>
                <span className="fs-3 fw-bold text-info">{finalEvaluation.communicationScore || '7.5'}/10</span>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="p-3 bg-light rounded border">
                <span className="small text-muted d-block">Practical</span>
                <span className="fs-3 fw-bold text-warning">{finalEvaluation.practicalScore || '8.0'}/10</span>
              </div>
            </div>
          </div>

          <p className="lead fs-6 text-dark max-w-xl mx-auto mb-4">
            {finalEvaluation.summaryFeedback}
          </p>

          <div className="d-flex justify-content-center gap-3">
            <Link
              to={`/evaluation?sessionId=${finalEvaluation.sessionId}`}
              className="btn btn-outline-primary px-4 py-2 fw-semibold d-flex align-items-center gap-2"
            >
              <Award size={18} />
              <span>View Full AI Evaluation Report & Q&A Breakdown</span>
            </Link>
            <button onClick={handleStartSession} className="btn btn-primary px-4 py-2 fw-semibold">
              Practice Another Session
            </button>
          </div>
        </div>
      ) : (
        /* Welcome / Setup Screen */
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="card shadow-sm border-0 p-5 bg-white text-center">
              <div className="bg-primary text-white p-3 rounded-circle d-inline-flex mx-auto mb-3">
                <Sparkles size={36} />
              </div>
              <h3 className="fw-bold text-dark mb-2">Welcome to Your AI Interview Coach</h3>
              <p className="text-muted mb-4">
                Designed to help you master full-stack (.NET + React) technical interviews, eliminate grammar hesitations, and land a 5–6 LPA+ offer.
              </p>

              <div className="row g-3 text-start mb-4">
                <div className="col-md-6">
                  <div className="p-3 rounded border bg-light h-100">
                    <h6 className="fw-bold text-primary d-flex align-items-center gap-2">
                      <ShieldCheck size={18} /> Daily Routine: 2 Sessions
                    </h6>
                    <ul className="small text-secondary ps-3 mb-0">
                      <li>Morning: 20m theory + 5m practical</li>
                      <li>Evening: 20m theory + 5m practical</li>
                      <li>AI adapts question difficulty dynamically</li>
                      <li>Follow-ups triggered on incomplete answers</li>
                    </ul>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="p-3 rounded border bg-light h-100">
                    <h6 className="fw-bold text-success d-flex align-items-center gap-2">
                      <Volume2 size={18} /> Zero Setup Voice Interview
                    </h6>
                    <ul className="small text-secondary ps-3 mb-0">
                      <li>Browser mic translates your voice to text</li>
                      <li>Browser speaker reads questions aloud</li>
                      <li>Real-time transcript streamed via SignalR</li>
                      <li>Deduplication prevents repeating past questions</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <button
                  onClick={handleStartSession}
                  className="btn btn-primary btn-lg px-5 py-3 fw-bold shadow"
                >
                  Start Morning 25-Min Interview Session
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default InterviewPage;
