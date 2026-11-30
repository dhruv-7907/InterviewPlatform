import { useEffect, useRef, useState, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';
import { API_BASE_URL } from '../utils/axiosInstance';

/**
 * Custom hook to connect to the backend SignalR InterviewHub.
 * Enables real-time streaming of transcript messages, live question prompts, and evaluation scores.
 */
export const useSignalR = (sessionId, onTranscriptReceived, eventHandlers = {}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const connectionRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const hubUrl = `${API_BASE_URL}/hubs/interview`;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => token || '',
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000])
      .configureLogging(signalR.LogLevel.Information)
      .build();

    connection.on('ReceiveTranscript', (speaker, text) => {
      if (onTranscriptReceived) {
        onTranscriptReceived(speaker, text);
      }
    });

    connection.on('QuestionAsked', (data) => {
      if (eventHandlers.onQuestionAsked) {
        eventHandlers.onQuestionAsked(data);
      }
    });

    connection.on('AnswerEvaluated', (data) => {
      if (eventHandlers.onAnswerEvaluated) {
        eventHandlers.onAnswerEvaluated(data);
      }
    });

    connection.on('SessionEnded', (data) => {
      if (eventHandlers.onSessionEnded) {
        eventHandlers.onSessionEnded(data);
      }
    });

    connection
      .start()
      .then(async () => {
        setIsConnected(true);
        setConnectionError(null);
        if (sessionId) {
          await connection.invoke('JoinSession', sessionId.toString());
        }
      })
      .catch((err) => {
        console.warn('SignalR Connection Error:', err);
        setConnectionError(err.message);
        setIsConnected(false);
      });

    connectionRef.current = connection;

    return () => {
      if (connectionRef.current) {
        if (sessionId && connectionRef.current.state === signalR.HubConnectionState.Connected) {
          connectionRef.current.invoke('LeaveSession', sessionId.toString()).catch(() => {});
        }
        connectionRef.current.stop();
      }
    };
  }, [sessionId]);

  const sendTranscript = useCallback(
    async (speaker, text) => {
      if (connectionRef.current && connectionRef.current.state === signalR.HubConnectionState.Connected) {
        try {
          await connectionRef.current.invoke('SendTranscript', sessionId ? sessionId.toString() : '0', speaker, text);
        } catch (err) {
          console.error('Failed to send transcript via SignalR:', err);
        }
      }
    },
    [sessionId]
  );

  return { isConnected, connectionError, sendTranscript };
};
