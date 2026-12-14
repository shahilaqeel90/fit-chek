import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api.js';

export default function useApiData(path, params = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== '' && value != null),
  ).toString();
  const url = query ? `${path}?${query}` : path;

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(url);
      setData(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload };
}
