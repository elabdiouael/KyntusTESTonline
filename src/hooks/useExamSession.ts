'use client';

import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { EXAM_DURATION_MS } from '@/config/exam';
import { QUESTIONS } from '@/data/questions';
import { createId } from '@/lib/id';
import { clearSession, loadSession, saveSession } from '@/lib/storage';
import type { ExamSession, FinishReason, Incident, OptionIndex } from '@/types/exam';

const INITIAL_SESSION: ExamSession = {
  id: '',
  stage: 'briefing',
  candidate: '',
  startedAt: null,
  endsAt: null,
  finishedAt: null,
  finishReason: null,
  currentIndex: 0,
  answers: {},
  flagged: [],
  incidents: [],
  blockedInputs: 0,
  fullscreenEnforced: true,
};

type Action =
  | { type: 'restore'; session: ExamSession }
  | { type: 'start'; id: string; candidate: string; at: number; fullscreenEnforced: boolean }
  | { type: 'answer'; questionId: number; option: OptionIndex }
  | { type: 'go'; index: number }
  | { type: 'step'; delta: 1 | -1 }
  | { type: 'toggle-flag'; questionId: number }
  | { type: 'incident'; incident: Incident }
  | { type: 'incident-update'; id: string; patch: Partial<Pick<Incident, 'kind' | 'durationMs'>> }
  | { type: 'blocked-input' }
  | { type: 'finish'; at: number; reason: FinishReason }
  | { type: 'reset' };

function clampIndex(index: number): number {
  return Math.min(QUESTIONS.length - 1, Math.max(0, index));
}

function reducer(state: ExamSession, action: Action): ExamSession {
  switch (action.type) {
    case 'restore':
      return { ...action.session, currentIndex: clampIndex(action.session.currentIndex) };
    case 'start':
      return {
        ...INITIAL_SESSION,
        id: action.id,
        stage: 'exam',
        candidate: action.candidate,
        startedAt: action.at,
        endsAt: action.at + EXAM_DURATION_MS,
        fullscreenEnforced: action.fullscreenEnforced,
      };
    case 'reset':
      return { ...INITIAL_SESSION, candidate: state.candidate };
    case 'incident-update':
      // La durée d'absence peut être connue après la fin du test (arrêt à la 3e violation).
      return {
        ...state,
        incidents: state.incidents.map((incident) =>
          incident.id === action.id ? { ...incident, ...action.patch } : incident,
        ),
      };
    default:
      break;
  }

  // Tout ce qui suit n'a de sens que pendant le test : une fois terminé, il est figé.
  if (state.stage !== 'exam') return state;

  switch (action.type) {
    case 'answer':
      return { ...state, answers: { ...state.answers, [action.questionId]: action.option } };
    case 'go':
      return { ...state, currentIndex: clampIndex(action.index) };
    case 'step':
      return { ...state, currentIndex: clampIndex(state.currentIndex + action.delta) };
    case 'toggle-flag':
      return {
        ...state,
        flagged: state.flagged.includes(action.questionId)
          ? state.flagged.filter((id) => id !== action.questionId)
          : [...state.flagged, action.questionId],
      };
    case 'incident':
      return { ...state, incidents: [...state.incidents, action.incident] };
    case 'blocked-input':
      return { ...state, blockedInputs: state.blockedInputs + 1 };
    case 'finish':
      return {
        ...state,
        stage: 'results',
        finishReason: action.reason,
        finishedAt: Math.min(action.at, state.endsAt ?? action.at),
      };
  }
}

export interface ExamSessionApi {
  readonly session: ExamSession;
  /** Faux tant que la session enregistrée n'a pas été relue (premier rendu). */
  readonly hydrated: boolean;
  /** Vrai si un test en cours a été retrouvé au chargement de la page. */
  readonly restoredMidExam: boolean;
  readonly start: (candidate: string, fullscreenEnforced: boolean) => void;
  readonly answer: (questionId: number, option: OptionIndex) => void;
  readonly goTo: (index: number) => void;
  readonly step: (delta: 1 | -1) => void;
  readonly toggleFlag: (questionId: number) => void;
  readonly addIncident: (incident: Incident) => void;
  readonly updateIncident: (
    id: string,
    patch: Partial<Pick<Incident, 'kind' | 'durationMs'>>,
  ) => void;
  readonly countBlockedInput: () => void;
  readonly finish: (reason: FinishReason) => void;
  readonly reset: () => void;
}

export function useExamSession(): ExamSessionApi {
  const [session, dispatch] = useReducer(reducer, INITIAL_SESSION);
  const [hydrated, setHydrated] = useState(false);
  const [restoredMidExam, setRestoredMidExam] = useState(false);

  useEffect(() => {
    const saved = loadSession();
    if (saved) {
      dispatch({ type: 'restore', session: saved });
      const stillRunning = saved.stage === 'exam' && Date.now() < (saved.endsAt ?? 0);
      if (saved.stage === 'exam' && !stillRunning) {
        dispatch({ type: 'finish', at: saved.endsAt ?? Date.now(), reason: 'timeout' });
      }
      setRestoredMidExam(stillRunning);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (session.stage === 'briefing') clearSession();
    else saveSession(session);
  }, [hydrated, session]);

  const start = useCallback((candidate: string, fullscreenEnforced: boolean) => {
    dispatch({ type: 'start', id: createId(), candidate, at: Date.now(), fullscreenEnforced });
  }, []);
  const answer = useCallback((questionId: number, option: OptionIndex) => {
    dispatch({ type: 'answer', questionId, option });
  }, []);
  const goTo = useCallback((index: number) => dispatch({ type: 'go', index }), []);
  const step = useCallback((delta: 1 | -1) => dispatch({ type: 'step', delta }), []);
  const toggleFlag = useCallback((questionId: number) => {
    dispatch({ type: 'toggle-flag', questionId });
  }, []);
  const addIncident = useCallback((incident: Incident) => {
    dispatch({ type: 'incident', incident });
  }, []);
  const updateIncident = useCallback(
    (id: string, patch: Partial<Pick<Incident, 'kind' | 'durationMs'>>) => {
      dispatch({ type: 'incident-update', id, patch });
    },
    [],
  );
  const countBlockedInput = useCallback(() => dispatch({ type: 'blocked-input' }), []);
  const finish = useCallback((reason: FinishReason) => {
    dispatch({ type: 'finish', at: Date.now(), reason });
  }, []);
  const reset = useCallback(() => {
    setRestoredMidExam(false);
    dispatch({ type: 'reset' });
  }, []);

  return useMemo(
    () => ({
      session,
      hydrated,
      restoredMidExam,
      start,
      answer,
      goTo,
      step,
      toggleFlag,
      addIncident,
      updateIncident,
      countBlockedInput,
      finish,
      reset,
    }),
    [
      session,
      hydrated,
      restoredMidExam,
      start,
      answer,
      goTo,
      step,
      toggleFlag,
      addIncident,
      updateIncident,
      countBlockedInput,
      finish,
      reset,
    ],
  );
}
