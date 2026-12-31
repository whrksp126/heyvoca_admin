// 고객 문의 — 앱에서 사용자가 보낸 문의에 답한다 (heyvoca_back app/routes/admin_support.py).
// 목록·필터(미답변 먼저) / 상세(내용·앱 버전·기기·사용자) / 답변 적기 / 상태 바꾸기.
import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Select, Spinner, Tag, Textarea, Field } from '@/components/ui/primitives';
import { Drawer } from '@/components/ui/overlays';
import { ApiError } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { fmtDate } from '@/features/reports/shared';
import { listSupport, getSupportSummary, getSupport, patchSupport, SUPPORT_CHANGED } from './api';

const CATEGORY_LABEL = {
  payment: '결제·보석', study: '학습·복습', word: '단어·뜻·발음', book: '단어장·상점', account: '계정·로그인',
  notify: '알림·위젯·소리', bug: '오류·느려짐', idea: '기능 제안', etc: '기타',
};
const STATUS_LABEL = { open: '미답변', answered: '답변 완료', closed: '종료' };
const STATUS_TONE = { open: 'red', answered: 'green', closed: 'gray' };
const REPLY_MAX = 2000;

export default function SupportPage({ onAuthError, adminId }) {
  const toast = useToast();
  const [filters, setFilters] = useState({ status: '', category: '', q: '' });
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ items: [], total: 0, has_more: false });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailId, setDetailId] = useState(null);

  const handleErr = useCallback((e, fallback) => {
    if (e instanceof ApiError && e.status === 401) { onAuthError?.(); return; }
    toast.error(e?.message || fallback);
  }, [onAuthError, toast]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, s] = await Promise.all([listSupport({ ...filters, page }), getSupportSummary(filters)]);
      setList(l?.data || { items: [], total: 0 });
      setSummary(s?.data || null);
    } catch (e) { handleErr(e, '문의 목록을 불러오지 못했습니다.'); }
    finally { setLoading(false); }
  }, [filters, page, handleErr]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (k, v) => { setPage(1); setFilters((f) => ({ ...f, [k]: v })); };
  const items = list.items || [];

  return (
    <div className="h-full overflow-y-auto px-4 py-4 sm:px-8 sm:py-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-layout-black">고객 문의</h2>
          <p className="text-sm text-layout-gray-300 mt-0.5">
            미답변 문의가 먼저 보입니다. 조건에 맞는 {list.total?.toLocaleString?.() ?? 0}건
          </p>
        </div>
        {summary && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(summary.by_status || {}).map(([s, n]) => (
              <Tag key={s} tone={STATUS_TONE[s]}>{STATUS_LABEL[s]} {n}</Tag>
            ))}
          </div>
        )}
      </div>

      {/* 필터 */}
      <Card className="p-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="상태">
          <option value="">상태 전체</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select value={filters.category} onChange={(e) => setFilter('category', e.target.value)} aria-label="분류">
          <option value="">분류 전체</option>
          {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}{summary ? ` (${summary.by_category?.[k] ?? 0})` : ''}</option>
          ))}
        </Select>
        <Input className="col-span-2" value={filters.q} onChange={(e) => setFilter('q', e.target.value)} placeholder="내용·주제·답변 검색" aria-label="검색" />
      </Card>

      {/* 목록 */}
      <Card className="overflow-hidden">
        {loading ? <Spinner label="문의 목록을 불러오는 중…" /> : items.length === 0 ? (
          <div className="py-12 text-center text-sm text-layout-gray-300">조건에 맞는 문의가 없습니다.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-layout-gray-50 text-layout-gray-400 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">접수 시각</th>
                  <th className="px-3 py-2 text-left">분류</th>
                  <th className="px-3 py-2 text-left">내용</th>
                  <th className="px-3 py-2 text-left">환경</th>
                  <th className="px-3 py-2 text-left">상태</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="border-t border-layout-gray-100 hover:bg-layout-gray-50 cursor-pointer" onClick={() => setDetailId(r.id)}>
                    <td className="px-3 py-2 whitespace-nowrap text-layout-gray-400">{fmtDate(r.created_at)}</td>
                    <td className="px-3 py-2 whitespace-nowrap"><Tag tone="pink">{r.category_label}</Tag></td>
                    <td className={`px-3 py-2 max-w-[360px] truncate ${r.status === 'open' ? 'font-semibold text-layout-black' : 'text-layout-gray-500'}`}>
                      {r.topic && <span className="mr-1.5 text-layout-gray-400">[{r.topic}]</span>}
                      {r.content}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-xs text-layout-gray-400">{r.platform || '-'} {r.app_version || ''}</td>
                    <td className="px-3 py-2"><Tag tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status] || r.status}</Tag></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {(page > 1 || list.has_more) && (
        <div className="flex justify-center gap-2">
          <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>이전</Button>
          <span className="text-sm text-layout-gray-400 self-center">{page} 페이지</span>
          <Button size="sm" variant="secondary" disabled={!list.has_more} onClick={() => setPage((p) => p + 1)}>다음</Button>
        </div>
      )}

      {detailId != null && (
        <SupportDetailDrawer
          id={detailId}
          adminId={adminId}
          onClose={() => setDetailId(null)}
          onChanged={() => { setDetailId(null); load(); window.dispatchEvent(new Event(SUPPORT_CHANGED)); }}
          handleErr={handleErr}
          toast={toast}
        />
      )}
    </div>
  );
}

function SupportDetailDrawer({ id, adminId, onClose, onChanged, handleErr, toast }) {
  const [r, setR] = useState(null);
  const [reply, setReply] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSupport(id)
      .then((res) => { setR(res?.data); setReply(res?.data?.reply || ''); })
      .catch((e) => handleErr(e, '문의를 불러오지 못했습니다.'));
  }, [id, handleErr]);

  const save = async (patch, done) => {
    setSaving(true);
    try {
      const push = (await patchSupport(id, patch))?.data?.push;
      toast.success(!push ? done : push.sent ? `${done} 알림도 보냈습니다.` : `${done} 알림 받을 기기가 없어, 사용자가 앱을 열면 보입니다.`);
      onChanged();
    } catch (e) { handleErr(e, '저장에 실패했습니다.'); }
    finally { setSaving(false); }
  };
  const setStatus = (status) => save({ status }, `'${STATUS_LABEL[status]}'(으)로 바꿨습니다.`);

  return (
    <Drawer open onClose={onClose} title={r ? `문의 #${r.id}` : '문의'} subtitle={r ? `${r.category_label} · ${fmtDate(r.created_at)}` : ''}>
      {!r ? <Spinner /> : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2 items-center">
            <Tag tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Tag>
            <Tag tone="pink">{r.category_label}</Tag>
            {r.topic && <Tag tone="blue">{r.topic}</Tag>}
          </div>

          <div className="p-3 rounded-lg bg-white border border-layout-gray-100 text-sm text-layout-black whitespace-pre-wrap break-words">{r.content}</div>

          <div className="text-xs text-layout-gray-400 space-y-0.5">
            <p>사용자 {r.user ? `${r.user.nickname} · ${r.user.email}` : '(없음)'}</p>
            <p className="text-layout-gray-300">{r.user_id}</p>
            <p>{r.platform || '-'} {r.os_version || ''} · 기기 {r.device || '-'} · 앱 {r.app_version || '-'}</p>
            {r.replied_at && <p>답변 {fmtDate(r.replied_at)}{r.replied_by ? ` · ${r.replied_by}` : ''}</p>}
          </div>

          <Field label="답변" hint={`저장하면 사용자에게 알림이 가고 앱에 그대로 보입니다. ${reply.length}/${REPLY_MAX}`}>
            <Textarea value={reply} maxLength={REPLY_MAX} rows={6} onChange={(e) => setReply(e.target.value)} placeholder="사용자에게 보낼 답변" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              loading={saving}
              disabled={!reply.trim() || reply.trim() === (r.reply || '')}
              onClick={() => save({ reply: reply.trim(), replied_by: adminId || null }, '답변을 저장했습니다.')}
            >
              {r.reply ? '답변 고치기' : '답변 저장'}
            </Button>
            {r.status !== 'closed' && <Button variant="secondary" loading={saving} onClick={() => setStatus('closed')}>종료</Button>}
            {r.status !== 'open' && <Button variant="ghost" loading={saving} onClick={() => setStatus('open')}>미답변으로 되돌리기</Button>}
            {r.status === 'closed' && r.reply && <Button variant="ghost" loading={saving} onClick={() => setStatus('answered')}>답변 완료로</Button>}
          </div>
        </div>
      )}
    </Drawer>
  );
}
