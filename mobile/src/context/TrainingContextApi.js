import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { trainingApi } from '../api/trainingApi';
import { useAuth } from './AuthContext'; 


const TrainingContext = createContext(null);


export const TrainingProvider = ({ children }) => {
  const { token } = useAuth(); 
  const [sessions, setSessions] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSessions = useCallback(async () => {
     console.log('Token in TrainingContextApi:', token);
    try {
      const res = await trainingApi.getMySessions(token);
      
      if (res?.success) {
        // Transform to the shape expected by the TrainingScreen
        const mapped = res.data.map(item => ({
          id: item.id,
          session: {
            id: item.session.id,
            title: item.session.title,
            date: item.session.date,
            notes: item.session.notes || '',
            totalDuration: item.session.totalDuration || 0,
          },
          drills: item.drills.map(d => ({
            drillName: d.drillName,
            duration: d.duration,
          })),
          status: item.status,
          coachNotes: item.coachNotes || '',
          completedAt: item.completedAt,
        }));
        setSessions(mapped);
      }
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
      setError(err.message);
    }
  }, [token]);

  const fetchRecommendations = useCallback(async () => {
    try {
      const res = await trainingApi.getMyRecommendations(token);
      if (res?.success) {
        // Map to expected shape: each has a `drill` object with drillName, duration, etc.
        const mapped = res.data.map(item => ({
          id: item.id,
          recommendation: item.recommendation,
          priorityLevel: item.priorityLevel,
          focusArea: item.focusArea,
          createdAt: item.createdAt,
          drill: {
            drillName: item.drillName,
            drillCategory: item.drillCategory,
            duration: item.duration,
            coachingTips: item.coachingTips,
          },
        }));
        setRecommendations(mapped);
      }
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
      setError(err.message);
    }
  }, [token]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([fetchSessions(), fetchRecommendations()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchSessions, fetchRecommendations]);

  // Auto‑fetch when the user is authenticated
  useEffect(() => {
    if (token) {
      refresh();
    }
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  // For compatibility with the existing TrainingScreen (which expects these functions)
  const getSessionsForPlayer = () => sessions;
  const getRecommendationsForPlayer = () => recommendations;

  const value = {
    sessions,
    recommendations,
    loading,
    error,
    refresh,
    getSessionsForPlayer,
    getRecommendationsForPlayer,
  };

  return (
    <TrainingContext.Provider value={value}>
      {children}
    </TrainingContext.Provider>
  );
};

export const useTraining = () => {
  const context = useContext(TrainingContext);
  if (!context) {
    throw new Error('useTraining must be used within a TrainingProvider');
  }
  return context;
};