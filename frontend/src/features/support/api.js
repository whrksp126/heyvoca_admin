// 고객 문의 엔드포인트 — Flask 프록시(/api/*) → heyvoca_back /admin/support*.
import { apiGet, apiPatch, buildQuery } from '@/lib/api';

export const listSupport = ({ page = 1, perPage = 50, ...filters } = {}) =>
  apiGet(`/api/support${buildQuery({ ...filters, page, per_page: perPage })}`);
export const getSupportSummary = (filters = {}) => apiGet(`/api/support/summary${buildQuery(filters)}`);
export const getSupport = (id) => apiGet(`/api/support/${id}`);
export const patchSupport = (id, patch) => apiPatch(`/api/support/${id}`, patch);

// 메뉴의 미답변 건수를 다시 읽으라는 신호 (답변·상태 변경 뒤)
export const SUPPORT_CHANGED = 'support:changed';
