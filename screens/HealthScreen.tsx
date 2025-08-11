import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { getHealth, type HealthResponse } from '../lib/api';

export const HealthScreen = () => {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const baseUrl = useMemo(() => {
    return (
      (globalThis as any).process?.env?.EXPO_PUBLIC_API_BASE_URL?.trim() || '/api/v1'
    );
  }, []);

  const onCheck = async () => {
    setLoading(true);
    setError(null);
    setData(null);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await getHealth(ctrl.signal);
      setData(res);
    } catch (e: any) {
      setError(e?.message || 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    onCheck();
    return () => abortRef.current?.abort();
  }, []);

  return (
    <View className={styles.container}>
      <Text className={styles.title}>Backend Health</Text>
      <Text className={styles.subtitle}>Base URL: {baseUrl}</Text>

      <View className={styles.row}>
        <Pressable onPress={onCheck} disabled={loading} className={styles.button}>
          <Text className={styles.buttonText}>{loading ? 'Checking…' : 'Check Health'}</Text>
        </Pressable>
      </View>

      {loading && (
        <View className={styles.center}>
          <ActivityIndicator />
        </View>
      )}

      {error && (
        <View className={styles.cardError}>
          <Text className={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {data && (
        <View className={styles.card}>
          <Text>status: {String(data.status ?? '')}</Text>
          <Text>db: {typeof data.db === 'object' ? JSON.stringify(data.db) : String(data.db)}</Text>
        </View>
      )}
    </View>
  );
};

const styles = {
  container: 'w-full',
  title: 'text-xl font-bold',
  subtitle: 'text-gray-600 mt-1',
  row: 'flex-row mt-4',
  button: 'bg-black px-4 py-2 rounded-md',
  buttonText: 'text-white font-medium',
  center: 'items-center mt-4',
  card: 'mt-4 p-3 rounded-md bg-gray-100',
  cardError: 'mt-4 p-3 rounded-md bg-red-100',
  errorText: 'text-red-700',
};

export default HealthScreen;
