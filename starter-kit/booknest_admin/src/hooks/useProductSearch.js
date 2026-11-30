import { useCallback, useEffect, useState } from 'react';
import api from '../api/axiosClient.js';

/**
 * Custom hook tải danh sách sản phẩm theo từ khoá, danh mục, trạng thái và trang.
 * Tự động huỷ request cũ bằng AbortController khi tham số thay đổi để tránh race condition.
 */
export default function useProductSearch({
  q = '',
  category = '',
  status = '',
  page = 1,
  limit = 8,
} = {}) {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let isCurrent = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const queryParams = { page, limit };
        const trimmedQ = typeof q === 'string' ? q.trim() : '';
        if (trimmedQ) queryParams.q = trimmedQ;
        if (category) queryParams.category = category;
        if (status) queryParams.status = status;

        const res = await api.get('/products', {
          params: queryParams,
          signal: controller.signal,
        });

        if (!isCurrent || controller.signal.aborted) return;

        setData(res.data?.data ?? []);
        setTotal(typeof res.data?.total === 'number' ? res.data.total : 0);
        setLoading(false);
      } catch (err) {
        if (
          !isCurrent ||
          controller.signal.aborted ||
          err?.code === 'ERR_CANCELED' ||
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError'
        ) {
          return;
        }
        setError(
          err.response?.data?.message || err.message || 'Đã có lỗi xảy ra',
        );
        setLoading(false);
      }
    }

    load();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [q, category, status, page, limit, reloadTick]);

  return { data, total, loading, error, refetch };
}
