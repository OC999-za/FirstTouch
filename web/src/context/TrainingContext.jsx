// src/context/TrainingContext.js
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { trainingApi } from '../lib/api/trainingApi';

const TrainingContext = createContext(null);

export function TrainingProvider({ children }) {
  const [drills, setDrills] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [playerSessions, setPlayerSessions] = useState([]);
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ── Load drills ──
  const fetchDrills = useCallback(async () => {
    try {
      const res = await trainingApi.getDrills();
      if (res?.success) {
        const mapped = res.data.map(d => ({
          id: d.id,
          drillName: d.drillName,
          drillCategory: d.drillCategory,
          duration: d.duration,
          coachingTips: d.coachingTips,
        }));
        setDrills(mapped);
      }
    } catch (err) {
      console.error('Failed to fetch drills:', err);
    }
  }, []);

  // ── Load sessions ──
  const fetchSessions = useCallback(async () => {
    try {
      const res = await trainingApi.getSessions();
      if (res?.success) {
        const sess = [];
        const ps = [];
        res.data.forEach(item => {
          sess.push({
            id: item.id,
            date: item.date,
            title: item.title,
            notes: item.notes,
            drillIds: (item.drills || []).map(d => d.id),
          });
          (item.players || []).forEach(p => {
            ps.push({
              id: p.playerSessionId,
              sessionId: item.id,
              playerId: p.playerId,
              playerName:p.name,
              status: p.status,
              coachNotes: p.coachNotes,
            });
          });
        });
        setSessions(sess);
        setPlayerSessions(ps);
      }
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
    }
  }, []);

  // ── Load roster ──
  const fetchRoster = useCallback(async () => {
    try {
      const res = await trainingApi.getRoster();
      if (res?.success) {
        setRoster(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch roster:', err);
    }
  }, []);

  // ── Refresh ──
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([fetchDrills(), fetchSessions(), fetchRoster()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchDrills, fetchSessions, fetchRoster]);

  // ── Add session ──
  const addSession = useCallback(async (sessionData, selectedPlayerIds) => {
    setLoading(true);
    try {
      const payload = {
        date: sessionData.date,
        title: sessionData.title,
        notes: sessionData.notes || '',
        drillIds: sessionData.drillIds,
        playerIds: selectedPlayerIds,
      };
      const res = await trainingApi.createSession(payload);
      if (res?.success) {
        await refresh();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to create session:', err);
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  // ── Update player session status ──
  const setPlayerSessionStatus = useCallback(async (playerSessionId, status, coachNotes) => {
    setLoading(true);
    try {
      const payload = { status, coachNotes: coachNotes || '' };
      const res = await trainingApi.updatePlayerSession(playerSessionId, payload);
      if (res?.success) {
        await refresh();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to update player session:', err);
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  // ── Initial load ──
  useEffect(() => {
    refresh();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    drills,
    sessions,
    playerSessions,
    roster,
    loading,
    error,
    addSession,
    setPlayerSessionStatus,
    refresh,
  };

  return (
    <TrainingContext.Provider value={value}>
      {children}
    </TrainingContext.Provider>
  );
}

export function useTraining() {
  const context = useContext(TrainingContext);
  if (!context) {
    throw new Error('useTraining must be used within a TrainingProvider');
  }
  return context;
}