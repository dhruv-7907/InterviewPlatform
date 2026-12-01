import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useSignalR } from '../hooks/useSignalR';
import { interviewApi } from '../api/interviewApi';
import InterviewTimer from '../components/interview/InterviewTimer';
import VoiceRecorder from '../components/interview/VoiceRecorder';
import TranscriptPanel from '../components/interview/TranscriptPanel';
import MultiSelectCategoryDropdown from '../components/interview/MultiSelectCategoryDropdown';
import InterviewerPersonaStage, { PERSONAS } from '../components/interview/InterviewerPersonaStage';
import {
  Play,
  Square,
  Volume2,
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  Flame,
  Terminal,
  Award,
  User,
  RefreshCw,
  Video,
  Eye,
  EyeOff,
  PanelLeft,
  PanelRight,
  Columns2,
  Mic,
  MicOff,
  Send,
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
  const [selectedCategories, setSelectedCategories] = useState([]);

  // Interviewer Persona State (Changes dynamically per interview)
  const [currentPersonaIndex, setCurrentPersonaIndex] = useState(0);
  const currentPersona = PERSONAS[currentPersonaIndex] || PERSONAS[0];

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

  // Panel Visibility (Hide / Show Left or Right Side)
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);

  const handleToggleLeftPanel = () => {
    if (showLeftPanel && !showRightPanel) {
      setShowLeftPanel(false);
      setShowRightPanel(true);
    } else {
      setShowLeftPanel((prev) => !prev);
    }
  };

  const handleToggleRightPanel = () => {
    if (showRightPanel && !showLeftPanel) {
      setShowRightPanel(false);
      setShowLeftPanel(true);
    } else {
      setShowRightPanel((prev) => !prev);
    }
  };

  const handleShowBothPanels = () => {
    setShowLeftPanel(true);
    setShowRightPanel(true);
  };

  const handleShowLeftOnly = () => {
    setShowLeftPanel(true);
    setShowRightPanel(false);
  };

  const handleShowRightOnly = () => {
    setShowLeftPanel(false);
    setShowRightPanel(true);
  };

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

  // Function to auto-match voice to persona gender
  const autoSelectVoiceForPersona = useCallback(
    (persona) => {
      if (!voices || voices.length === 0 || !persona) return;
      const englishVoices = voices.filter((v) => v.lang.startsWith('en'));
      if (englishVoices.length === 0) return;

      let matched = null;
      if (persona.gender === 'female') {
        matched =
          englishVoices.find((v) => /female|zira|samantha|karen|victoria|catherine|jenny|hazel/i.test(v.name)) ||
          englishVoices.find((v) => !/david|mark|george|male|guy/i.test(v.name));
      } else {
        matched =
          englishVoices.find((v) => /male|david|mark|guy|george|ryan|james/i.test(v.name)) ||
          englishVoices.find((v) => !/female|zira|samantha|karen/i.test(v.name));
      }

      if (matched && setSelectedVoice) {
        setSelectedVoice(matched);
      }
    },
    [voices, setSelectedVoice]
  );

  // Sync voice when voices list loads or persona changes
  useEffect(() => {
    if (voices.length > 0 && currentPersona) {
      autoSelectVoiceForPersona(currentPersona);
    }
  }, [voices, currentPersona, autoSelectVoiceForPersona]);

  // Handler to switch persona manually or randomly
  const handleNextPersona = () => {
    const nextIdx = (currentPersonaIndex + 1) % PERSONAS.length;
    setCurrentPersonaIndex(nextIdx);
    autoSelectVoiceForPersona(PERSONAS[nextIdx]);
  };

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

      // Rotate/randomize interviewer for each interview session
      const nextPersonaIdx = (currentPersonaIndex + 1) % PERSONAS.length;
      setCurrentPersonaIndex(nextPersonaIdx);
      autoSelectVoiceForPersona(PERSONAS[nextPersonaIdx]);

      const response = await interviewApi.startSession(
        sessionType,
        selectedCategories.length > 0 ? selectedCategories : null
      );

      if (response.success && response.data) {
        const data = response.data;
        setSessionId(data.sessionId);
        setCurrentSessionQuestionId(data.sessionQuestionId);

        setCurrentQuestion({
          text: data.firstQuestion,
          category: data.category || (selectedCategories.length > 0 ? selectedCategories.join(', ') : 'All Categories'),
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
          title: `Question #1 (${data.category || 'Interview Question'})`,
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
            grammarMistakes: aiData.grammarMistakes || [],
            englishSuggestion: aiData.englishSuggestion || null,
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
    <div className="container-fluid px-3 px-md-4 py-3">
      {/* Top Control Bar */}
      <div className="card shadow-sm border-0 mb-3 bg-white">
        <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 px-3">
          {!sessionActive ? (
            <>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <select
                  className="form-select form-select-sm w-auto"
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value)}
                >
                  <option value="Morning">Morning Session (20m Theory + 5m Practical)</option>
                  <option value="Evening">Evening Session (20m Theory + 5m Practical)</option>
                </select>

                <MultiSelectCategoryDropdown
                  categories={CATEGORIES}
                  selectedCategories={selectedCategories}
                  onChange={setSelectedCategories}
                  disabled={sessionActive}
                />
              </div>

              <button
                onClick={handleStartSession}
                className="btn btn-primary d-flex align-items-center gap-2 px-4 fw-semibold shadow-sm"
              >
                <Play size={18} />
                <span>Start 25-Min Interview</span>
              </button>
            </>
          ) : (
            <>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="badge bg-light text-dark border px-3 py-2 small d-flex align-items-center gap-2">
                  <Flame size={14} className="text-danger" />
                  <span>{sessionType} Practice Active</span>
                </span>
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2 small d-flex align-items-center gap-1">
                  <User size={13} />
                  <span>{currentPersona.name}</span>
                </span>
              </div>

              <button
                onClick={handleEndSession}
                className="btn btn-danger btn-sm d-flex align-items-center gap-2 px-3 py-2 fw-semibold shadow-sm"
              >
                <Square size={15} />
                <span>End Interview</span>
              </button>
            </>
          )}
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
        <>
          {/* Panel Visibility / Focus Layout Bar */}
          <div className="card shadow-sm border-0 mb-3 bg-white">
            <div className="card-body py-2 px-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="small fw-semibold text-secondary me-1">View:</span>
                <div className="btn-group btn-group-sm" role="group" aria-label="Panel layout">
                  <button
                    type="button"
                    onClick={handleShowBothPanels}
                    className={`btn d-flex align-items-center gap-1 ${
                      showLeftPanel && showRightPanel ? 'btn-primary' : 'btn-outline-secondary'
                    }`}
                  >
                    <Columns2 size={14} />
                    <span>Both</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShowLeftOnly}
                    className={`btn d-flex align-items-center gap-1 ${
                      showLeftPanel && !showRightPanel ? 'btn-primary' : 'btn-outline-secondary'
                    }`}
                  >
                    <PanelLeft size={14} />
                    <span>Left Only</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShowRightOnly}
                    className={`btn d-flex align-items-center gap-1 ${
                      !showLeftPanel && showRightPanel ? 'btn-primary' : 'btn-outline-secondary'
                    }`}
                  >
                    <PanelRight size={14} />
                    <span>Right Only</span>
                  </button>
                </div>
              </div>

              <div className="d-flex flex-wrap align-items-center gap-2">
                {!showRightPanel && currentQuestion.text && (
                  <button
                    type="button"
                    onClick={() => speakQuestion(currentQuestion.text)}
                    className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                    title="Repeat current question"
                  >
                    <Volume2 size={14} />
                    <span>Repeat Q#{currentQuestion.order}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleLeftPanel}
                  className={`btn btn-sm d-flex align-items-center gap-1 ${
                    showLeftPanel ? 'btn-outline-secondary' : 'btn-outline-primary'
                  }`}
                  title={showLeftPanel ? 'Hide left video & mic panel' : 'Show left video & mic panel'}
                >
                  {showLeftPanel ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{showLeftPanel ? 'Hide Left' : 'Show Left'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleRightPanel}
                  className={`btn btn-sm d-flex align-items-center gap-1 ${
                    showRightPanel ? 'btn-outline-secondary' : 'btn-outline-primary'
                  }`}
                  title={showRightPanel ? 'Hide right question & transcript panel' : 'Show right question & transcript panel'}
                >
                  {showRightPanel ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{showRightPanel ? 'Hide Right' : 'Show Right'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="row g-4">
            {/* Left Column: Video Call Interviewer Stage & Mic Voice Input */}
            <div
              className={
                !showLeftPanel
                  ? 'd-none'
                  : showRightPanel
                  ? 'col-lg-6 d-flex flex-column gap-3'
                  : 'col-12 col-lg-9 col-xl-8 mx-auto d-flex flex-column gap-3'
              }
            >
              {/* The Virtual Interviewer Video Stage */}
              <InterviewerPersonaStage
                persona={currentPersona}
                onNextPersona={handleNextPersona}
                isSpeaking={isSpeaking}
                isListening={isListening}
                isSubmitting={isSubmitting}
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

            {/* Right Column: Timer, Active Question, Code Snippet & Transcript */}
            <div
              className={
                !showRightPanel
                  ? 'd-none'
                  : showLeftPanel
                  ? 'col-lg-6 d-flex flex-column gap-3'
                  : 'col-12 col-lg-10 col-xl-9 mx-auto d-flex flex-column gap-3'
              }
            >
              {/* Compact Quick Mic Bar when Left Panel is hidden */}
              {!showLeftPanel && (
                <div className="card shadow-sm border-0 p-3 bg-white">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <button
                        type="button"
                        onClick={() => (isListening ? stopListening() : startListening())}
                        disabled={isSubmitting}
                        className={`btn btn-sm d-flex align-items-center gap-1 px-3 fw-semibold ${
                          isListening ? 'btn-danger' : 'btn-primary'
                        }`}
                      >
                        {isListening ? <Mic size={15} /> : <MicOff size={15} />}
                        <span>{isListening ? 'Stop Mic' : 'Start Mic'}</span>
                      </button>
                      <span className="small text-secondary text-truncate" style={{ maxWidth: '340px' }}>
                        {transcript || interimTranscript
                          ? `${transcript} ${interimTranscript}`.trim()
                          : isListening
                          ? 'Listening...'
                          : 'Left panel hidden — use quick mic or show left panel'}
                      </span>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      {(transcript.trim() || interimTranscript.trim()) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isListening) stopListening();
                            const finalAnswer = transcript.trim() || interimTranscript.trim();
                            if (finalAnswer) handleSubmitAnswer(finalAnswer);
                          }}
                          disabled={isSubmitting}
                          className="btn btn-sm btn-success d-flex align-items-center gap-1 px-3"
                        >
                          <Send size={14} />
                          <span>{isSubmitting ? 'Evaluating...' : 'Submit'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleShowBothPanels}
                        className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                      >
                        <Eye size={14} />
                        <span>Show Left</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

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

            {/* Current Question Card */}
            <div className="card shadow-sm border-0 p-4 bg-white">
              {/* Follow-up Banner if active */}
              {currentQuestion.isFollowUp && (
                <div className="alert alert-warning py-2 px-3 mb-3 small d-flex align-items-center gap-2">
                  <HelpCircle size={16} className="text-warning flex-shrink-0" />
                  <div>
                    <strong>Follow-Up Question:</strong> {currentPersona.name} is probing for deeper elaboration on your previous answer.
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

            {/* Live Transcript Panel */}
            <TranscriptPanel
              messages={messages}
              signalRConnected={signalRConnected}
              isAIThinking={isSubmitting}
            />
            </div>
          </div>
        </>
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
        /* Welcome / Setup Screen with Live Persona Showcase */
        <div className="card shadow-sm border-0 p-4 p-md-5 bg-white text-center w-100">
          <div className="bg-primary text-white p-3 rounded-circle d-inline-flex mx-auto mb-3">
            <Video size={36} />
          </div>
          <h3 className="fw-bold text-dark mb-2">Face-to-Face AI Voice Interview Studio</h3>
          <p className="text-muted mb-4">
            Experience realistic 1-on-1 virtual video interviews with dynamic technical architects. Master .NET 9, React 19, and English fluency without pressure.
          </p>

          {/* Ready Interviewer Showcase Card */}
          <div className="card border bg-light p-3 mb-4 mx-auto text-start w-100" style={{ maxWidth: '720px' }}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3">
                <img
                  src={currentPersona.avatar}
                  alt={currentPersona.name}
                  onError={(e) => { e.target.src = currentPersona.fallbackAvatar; }}
                  className="rounded-circle border border-primary shadow-sm"
                  style={{ width: '64px', height: '64px', objectFit: 'cover' }}
                />
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <h6 className="fw-bold mb-0 text-dark">{currentPersona.name}</h6>
                    <span className="badge bg-primary text-white" style={{ fontSize: '0.68rem' }}>Assigned Interviewer</span>
                  </div>
                  <p className="text-primary small mb-0 fw-semibold">{currentPersona.role}</p>
                  <p className="text-secondary small mb-0">{currentPersona.company} • Focus: {currentPersona.tags.join(', ')}</p>
                </div>
              </div>

              <button
                onClick={handleNextPersona}
                className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2"
                title="Change to another interviewer"
              >
                <RefreshCw size={13} />
                <span>Switch Person</span>
              </button>
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="row g-3 text-start mb-4">
            <div className="col-md-6">
              <div className="p-3 rounded border bg-light h-100">
                <h6 className="fw-bold text-primary d-flex align-items-center gap-2">
                  <ShieldCheck size={18} /> Daily Routine: 2 Sessions
                </h6>
                <ul className="small text-secondary ps-3 mb-0">
                  <li>Morning: 20m theory + 5m practical</li>
                  <li>Evening: 20m theory + 5m practical</li>
                  <li>Interviewer persona changes each session</li>
                  <li>Adaptive difficulty + follow-up probing</li>
                </ul>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 rounded border bg-light h-100">
                <h6 className="fw-bold text-success d-flex align-items-center gap-2">
                  <Volume2 size={18} /> Face-to-Face Voice Immersion
                </h6>
                <ul className="small text-secondary ps-3 mb-0">
                  <li>Speaking animation & live audio equalizer</li>
                  <li>Candidate Picture-in-Picture window</li>
                  <li>Automatic Male/Female natural voice sync</li>
                  <li>Zero latency browser speech recognition</li>
                </ul>
              </div>
            </div>
          </div>

          <div>
            <button
              onClick={handleStartSession}
              className="btn btn-primary btn-lg px-5 py-3 fw-bold shadow d-inline-flex align-items-center gap-2"
            >
              <Play size={20} />
              <span>Start 25-Min Interview with {currentPersona.name.split(' ')[0]}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default InterviewPage;
