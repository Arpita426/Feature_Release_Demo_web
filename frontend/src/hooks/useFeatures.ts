import { useState, useEffect, useCallback, useRef } from 'react';
import { FeatureFlag, FeatureApiResponse } from '../types/feature';
import { AuthUser } from '../types/auth';
import { fetchDemoFeatures } from '../services/featureApi';

export function useFeatures(user: AuthUser | null, token: string | null) {
  const [features, setFeatures] = useState<FeatureFlag[]>([]);
  const [environment, setEnvironment] = useState<string>('Loading...');
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  const isFetchingRef = useRef(false);
  const requestSeqRef = useRef(0);

  const refreshFeatures = useCallback(async () => {
    if (!user || !token) {
      setFeatures([]);
      setIsConnected(false);
      setError(null);
      return;
    }

    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    const seq = ++requestSeqRef.current;
    setIsLoading(true);

    try {
      const data: FeatureApiResponse = await fetchDemoFeatures(token);
      if (seq !== requestSeqRef.current) return;
      setLastFetched(new Date(data.fetchedAt || Date.now()));
      if (data.status === 'connected') {
        setIsConnected(true);
        setEnvironment(data.environment || 'qa-testing');
        setFeatures(data.features || []);
        setError(null);
      } else {
        setIsConnected(false);
        setEnvironment(data.environment || 'Offline');
        setFeatures([]);
        setError(data.error || 'Feature flags service unavailable. Using safe defaults.');
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setIsConnected(false);
      setError((err as Error).message || 'Unexpected error while fetching features');
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false);
        isFetchingRef.current = false;
      }
    }
  }, [user, token]);

  useEffect(() => {
    if (!user || !token) {
      requestSeqRef.current++;
      isFetchingRef.current = false;
      setFeatures([]);
      setIsConnected(false);
      setError(null);
      return;
    }

    void refreshFeatures();
    const intervalId = setInterval(() => {
      void refreshFeatures();
    }, 5000);
    return () => clearInterval(intervalId);
  }, [user, token, refreshFeatures]);

  /**
   * Safe helper to evaluate feature flag state.
   * If flag doesn't exist, API is down, or killSwitch is enabled, returns defaultValue (false).
   */
  const getFeature = useCallback(
    (key: string, defaultValue = false): boolean => {
      const match = features.find((f) => f.key === key);
      if (!match) return defaultValue;
      if (match.killSwitch) return false;
      return match.enabled;
    },
    [features]
  );

  return {
    userId: user?.id ?? '',
    features,
    environment,
    isConnected,
    isLoading,
    error,
    lastFetched,
    getFeature,
    refreshFeatures,
  };
}
