import { useCallback, useEffect, useState } from 'react';
import { refundService } from '@/services/refundService';
import type { Refund, RefundEligibility } from '@/types/refund';

export function useRefunds(status?: string) {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await refundService.getMyRefunds({ status });
      setRefunds(result.refunds);
      setTotal(result.total);
      setError(null);
    } catch (err: any) {
      setError(err?.message ?? 'Unable to load refunds.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  return { refunds, total, loading, error, reload: load };
}

export function useRefund(refundId: string) {
  const [refund, setRefund] = useState<Refund | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!refundId) return;
    setLoading(true);
    try {
      const next = await refundService.getRefund(refundId);
      setRefund(next);
      setError(null);
    } catch (err: any) {
      setError(err?.message ?? 'Unable to load refund.');
    } finally {
      setLoading(false);
    }
  }, [refundId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  return { refund, loading, error, reload: load };
}

export function useOrderRefundEligibility(orderId: string) {
  const [eligibility, setEligibility] = useState<RefundEligibility | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    refundService
      .getOrderEligibility(orderId)
      .then(setEligibility)
      .catch(() => setEligibility({ eligible: false, reason: 'Unable to check eligibility.' }))
      .finally(() => setLoading(false));
  }, [orderId]);

  return { eligibility, loading };
}
