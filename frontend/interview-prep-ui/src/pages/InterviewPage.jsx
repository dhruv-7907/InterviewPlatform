import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useSignalR } from '../hooks/useSignalR';
import { interviewApi } from '../api/interviewApi';
import InterviewTimer from '../components/interview/InterviewTimer';
import VoiceRecorder from '../components/interview/VoiceRecorder';
import TranscriptPanel from '../components/interview/TranscriptPanel';
import MultiSelectCategoryDropdown from '../components/interview/MultiSelectCategoryDropdown';
import MultiSelectPracticeStatusDropdown from '../components/interview/MultiSelectPracticeStatusDropdown';
import InterviewerPersonaStage, { PERSONAS } from '../components/interview/InterviewerPersonaStage';
import {
  Square,
  Volume2,
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  Terminal,
  Award,
  Eye,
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
  const [selectedPracticeStatuses, setSelectedPracticeStatuses] = useState([]);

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

  // Speech Recognition & AI Audio Refinement State
  const [speechLang, setSpeechLang] = useState('en-IN');
  const [aiRefineEnabled, setAiRefineEnabled] = useState(true);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speechAiVerified, setSpeechAiVerified] = useState(false);
  const refinePromiseRef = useRef(null);

  // Panel Visibility (Hide / Show Left or Right Side)
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [sessionSecondsLeft, setSessionSecondsLeft] = useState(25 * 60);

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

  // 2. Browser Speech Recognition + Context Matching + Audio Capture
  const {
    isListening,
    transcript,
    interimTranscript,
    error: speechError,
    hasRecordedAudio,
    startListening,
    stopListening,
    resetTranscript,
    setTranscript,
    clearRecordedAudio,
    getRecordedAudio,
  } = useSpeechRecognition({
    lang: speechLang,
    continuous: true,
    interimResults: true,
    maxAlternatives: 5,
    questionText: currentQuestion.text,
    category: currentQuestion.category,
    enableAudioCapture: aiRefineEnabled,
  });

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

  // Refine captured mic audio via Gemini AI for high-accuracy technical terms
  const refineAudioTranscript = useCallback(
    async (audioResult, roughText) => {
      if (!audioResult?.blob || audioResult.blob.size < 1000 || audioResult.blob.size > 1_000_000) {
        return roughText;
      }

      if (refinePromiseRef.current) {
        return await refinePromiseRef.current;
      }

      const prefix = (audioResult.segmentPrefix || '').trim();
      const roughSuffix =
        prefix && roughText.startsWith(prefix)
          ? roughText.slice(prefix.length).trim()
          : roughText;

      const task = (async () => {
        try {
          setIsTranscribing(true);
          const res = await interviewApi.transcribeAudio(
            audioResult.blob,
            audioResult.mimeType,
            currentQuestion.text,
            currentQuestion.category,
            roughSuffix
          );
          if (res?.success && res?.data?.usedAi && res.data.transcript?.trim()) {
            const refinedSegment = res.data.transcript.trim();
            const combined = prefix ? `${prefix} ${refinedSegment}`.trim() : refinedSegment;
            setTranscript(combined);
            setSpeechAiVerified(true);
            clearRecordedAudio();
            return combined;
          }
        } catch (err) {
          console.warn('AI audio transcription refinement skipped:', err);
        } finally {
          setIsTranscribing(false);
          refinePromiseRef.current = null;
        }
        return roughText;
      })();

      refinePromiseRef.current = task;
      return await task;
    },
    [currentQuestion.text, currentQuestion.category, setTranscript, clearRecordedAudio]
  );

  const handleStartListening = useCallback(() => {
    stopSpeaking(); // Prevent interviewer TTS voice from leaking into mic
    setSpeechAiVerified(false);
    startListening();
  }, [stopSpeaking, startListening]);

  const handleStopListening = useCallback(async () => {
    const roughSnapshot = `${transcript} ${interimTranscript}`.trim();
    const audioResult = await stopListening();
    if (aiRefineEnabled && audioResult?.blob && audioResult.blob.size >= 1000) {
      await refineAudioTranscript(audioResult, roughSnapshot);
    }
  }, [transcript, interimTranscript, stopListening, aiRefineEnabled, refineAudioTranscript]);

  const handleRefineWithAi = useCallback(async () => {
    const audioResult = getRecordedAudio();
    const roughSnapshot = `${transcript} ${interimTranscript}`.trim();
    if (audioResult?.blob) {
      await refineAudioTranscript(audioResult, roughSnapshot);
    }
  }, [getRecordedAudio, transcript, interimTranscript, refineAudioTranscript]);

  const handleManualTranscriptChange = useCallback(
    (newText) => {
      setTranscript(newText);
      setSpeechAiVerified(false);
      clearRecordedAudio();
    },
    [setTranscript, clearRecordedAudio]
  );

  const handleResetTranscript = useCallback(() => {
    setSpeechAiVerified(false);
    resetTranscript();
  }, [resetTranscript]);

  const handleChangeSpeechLang = useCallback(
    async (newLang) => {
      if (isListening) {
        await stopListening();
      }
      setSpeechLang(newLang);
    },
    [isListening, stopListening]
  );

  // Start Session Handler
  const handleStartSession = async () => {
    try {
      setApiError(null);
      setSessionCompleted(false);
      setFinalEvaluation(null);
      setMessages([]);

      // Keep the selected interviewer and sync voice
      autoSelectVoiceForPersona(currentPersona);

      const response = await interviewApi.startSession(
        sessionType,
        selectedCategories.length > 0 ? selectedCategories : null,
        selectedPracticeStatuses.length > 0 ? selectedPracticeStatuses : null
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
    let finalAnswer = (answerText ?? `${transcript} ${interimTranscript}`).trim();
    if (!finalAnswer || !sessionId || !currentSessionQuestionId) return;

    try {
      setIsSubmitting(true);
      setApiError(null);

      if (refinePromiseRef.current) {
        finalAnswer = await refinePromiseRef.current;
      } else if (isListening) {
        const audioResult = await stopListening();
        if (aiRefineEnabled && audioResult?.blob && audioResult.blob.size >= 1000) {
          finalAnswer = await refineAudioTranscript(audioResult, finalAnswer);
        }
      } else if (aiRefineEnabled && hasRecordedAudio && !speechAiVerified) {
        const audioResult = getRecordedAudio();
        if (audioResult?.blob && audioResult.blob.size >= 1000) {
          finalAnswer = await refineAudioTranscript(audioResult, finalAnswer);
        }
      }

      // 1. Add Candidate's spoken response to timeline
      const candidateMsg = {
        speaker: 'Candidate',
        text: finalAnswer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, candidateMsg]);
      handleResetTranscript();

      // 2. Broadcast via SignalR
      sendTranscript('Candidate', finalAnswer);

      // 3. Submit to backend API
      const res = await interviewApi.submitAnswer(sessionId, currentSessionQuestionId, finalAnswer);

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
            conceptStatus: aiData.conceptStatus,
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
      {apiError && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          <strong>Error:</strong> {apiError}
          <button type="button" className="btn-close" onClick={() => setApiError(null)} />
        </div>
      )}

      {/* Main Grid */}
      {sessionActive ? (
        <>
          {/* Single Top Control Bar: View Switcher on Left, Repeat Q & End Interview on Right */}
          <div
            className="card border bg-white mb-3"
            style={{ borderRadius: '12px', borderColor: '#e2e8f0', boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)' }}
          >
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
                {currentQuestion.text && (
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
                  onClick={handleEndSession}
                  className="btn btn-danger btn-sm d-flex align-items-center gap-2 px-3 fw-semibold shadow-sm"
                >
                  <Square size={14} />
                  <span>End Interview</span>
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
                  ? 'col-lg-6'
                  : 'col-12'
              }
            >
              <div className={showRightPanel ? 'd-flex flex-column gap-3' : 'row g-4 align-items-stretch'}>
                <div className={showRightPanel ? '' : 'col-lg-6 d-flex flex-column'}>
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
                    secondsLeft={sessionSecondsLeft}
                    initialMinutes={25}
                    questionType={currentQuestion.questionType}
                    currentQuestionText={currentQuestion.text}
                    questionOrder={currentQuestion.order}
                    transcript={transcript}
                    interimTranscript={interimTranscript}
                    onStartListening={handleStartListening}
                    onStopListening={handleStopListening}
                    onFinishAnswer={() => {
                      const finalAnswer = `${transcript} ${interimTranscript}`.trim();
                      if (finalAnswer) handleSubmitAnswer(finalAnswer);
                    }}
                    onEndSession={handleEndSession}
                    messages={messages}
                  />
                </div>

                <div className={showRightPanel ? '' : 'col-lg-6 d-flex flex-column'}>
                  {/* Mic Voice Recorder & Live Speech Transcript */}
                  <VoiceRecorder
                    isListening={isListening}
                    transcript={transcript}
                    interimTranscript={interimTranscript}
                    onStartListening={handleStartListening}
                    onStopListening={handleStopListening}
                    onSubmitAnswer={handleSubmitAnswer}
                    onResetTranscript={handleResetTranscript}
                    onChangeTranscript={handleManualTranscriptChange}
                    speechLang={speechLang}
                    onChangeSpeechLang={handleChangeSpeechLang}
                    aiRefineEnabled={aiRefineEnabled}
                    onToggleAiRefine={setAiRefineEnabled}
                    isTranscribing={isTranscribing}
                    speechAiVerified={speechAiVerified}
                    hasRecordedAudio={hasRecordedAudio}
                    onRefineWithAi={handleRefineWithAi}
                    isSubmitting={isSubmitting}
                    errorMessage={speechError}
                  />
                </div>
              </div>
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
                        onClick={() => (isListening ? handleStopListening() : handleStartListening())}
                        disabled={isSubmitting || isTranscribing}
                        className={`btn btn-sm d-flex align-items-center gap-1 px-3 fw-semibold ${
                          isListening ? 'btn-danger' : 'btn-primary'
                        }`}
                      >
                        {isListening ? <Mic size={15} /> : <MicOff size={15} />}
                        <span>{isListening ? 'Stop Mic' : 'Start Mic'}</span>
                      </button>
                      <span className="small text-secondary text-truncate" style={{ maxWidth: '340px' }}>
                        {isTranscribing
                          ? 'Refining technical words with AI...'
                          : transcript || interimTranscript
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
                            const finalAnswer = `${transcript} ${interimTranscript}`.trim();
                            if (finalAnswer) handleSubmitAnswer(finalAnswer);
                          }}
                          disabled={isSubmitting || isTranscribing}
                          className="btn btn-sm btn-success d-flex align-items-center gap-1 px-3"
                        >
                          <Send size={14} />
                          <span>{isSubmitting ? 'Evaluating...' : isTranscribing ? 'Refining...' : 'Submit'}</span>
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
              onTick={setSessionSecondsLeft}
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
        /* Minimal Setup Screen */
        <div className="d-flex justify-content-center py-4">
          <div
            className="card border bg-white text-center p-4 p-md-5 w-100"
            style={{ maxWidth: '720px', borderRadius: '16px', boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)' }}
          >
            <h2 className="fw-bold text-dark mb-2" style={{ fontSize: '1.85rem' }}>
              Voice interview
            </h2>
            <p className="text-secondary mb-4" style={{ fontSize: '1rem' }}>
              A face-to-face practice call, just like the real thing.
            </p>

            {/* Interviewer Info */}
            <div
              className="d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 rounded-3 text-start mb-4"
              style={{ backgroundColor: '#f3f6fa' }}
            >
              <div className="d-flex align-items-center gap-3">
                <img
                  src={currentPersona.avatar}
                  alt={currentPersona.name}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = currentPersona.fallbackAvatar;
                  }}
                  className="rounded-circle border shadow-sm flex-shrink-0"
                  style={{ width: '56px', height: '56px', objectFit: 'cover', objectPosition: 'top center' }}
                />
                <div>
                  <div className="fw-bold text-dark" style={{ fontSize: '1.05rem' }}>
                    {currentPersona.name}
                  </div>
                  <div className="text-secondary small">{currentPersona.role}</div>
                </div>
              </div>

              <select
                aria-label="Change interviewer"
                title="Change interviewer"
                className="form-select form-select-sm border bg-white text-dark w-auto"
                style={{ borderRadius: '8px', height: '36px' }}
                value={currentPersonaIndex}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setCurrentPersonaIndex(idx);
                  autoSelectVoiceForPersona(PERSONAS[idx]);
                }}
              >
                {PERSONAS.map((persona, idx) => (
                  <option key={persona.id} value={idx}>
                    {persona.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Session, Category & Practice Status Controls */}
            <div className="row g-3 mb-4 text-start">
              <div className="col-md-4">
                <select
                  className="form-select border bg-white text-dark px-3 w-100"
                  style={{ borderRadius: '8px', height: '42px' }}
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value)}
                >
                  <option value="Morning">Morning session · 25 min</option>
                  <option value="Evening">Evening session · 25 min</option>
                </select>
              </div>
              <div className="col-md-4">
                <MultiSelectCategoryDropdown
                  categories={CATEGORIES}
                  selectedCategories={selectedCategories}
                  onChange={setSelectedCategories}
                  disabled={sessionActive}
                  minimal
                />
              </div>
              <div className="col-md-4">
                <MultiSelectPracticeStatusDropdown
                  selectedStatuses={selectedPracticeStatuses}
                  onChange={setSelectedPracticeStatuses}
                  disabled={sessionActive}
                  minimal
                />
              </div>
            </div>

            {/* Primary CTA */}
            <div>
              <button
                onClick={handleStartSession}
                className="btn btn-primary px-4 fw-semibold"
                style={{ borderRadius: '10px', minWidth: '176px', height: '44px' }}
              >
                Start interview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InterviewPage;
