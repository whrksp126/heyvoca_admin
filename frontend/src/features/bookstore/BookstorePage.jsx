// 북스토어 관리 — 1.2.0 앱 상점 카드 디자인 그대로 재현.
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Trash } from '@phosphor-icons/react';
import { Button, Spinner } from '@/components/ui/primitives';
import { ConfirmModal } from '@/components/ui/overlays';
import { listBookstores, getCategories, deleteBookstore } from '@/lib/endpoints';
import { ApiError } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useInfiniteList } from '@/lib/useInfiniteList';
import { getList, setList } from '@/lib/listCache';
import BookstoreFormModal from './BookstoreFormModal';

// 앱과 동일한 커버 이미지 (카테고리 키 → 파일)
import bkBasic from '@/assets/app/shop/bk_basic.webp';
import bkBiz from '@/assets/app/shop/bk_biz.webp';
import bkDaily from '@/assets/app/shop/bk_daily.webp';
import bkEdu from '@/assets/app/shop/bk_edu.webp';
import bkExam from '@/assets/app/shop/bk_exam.webp';
import bkFood from '@/assets/app/shop/bk_food.webp';
import bkJlpt from '@/assets/app/shop/bk_jlpt.webp';
import bkMedical from '@/assets/app/shop/bk_medical.webp';
import bkSuneung from '@/assets/app/shop/bk_suneung.webp';
import bkTheme from '@/assets/app/shop/bk_theme.webp';
import bkToeic from '@/assets/app/shop/bk_toeic.webp';
import bkTravel from '@/assets/app/shop/bk_travel.webp';
import gemImg from '@/assets/app/icon-gem.png';

const COVER_MAP = {
  basic: bkBasic, biz: bkBiz, daily: bkDaily, edu: bkEdu,
  exam: bkExam, food: bkFood, jlpt: bkJlpt, medical: bkMedical,
  suneung: bkSuneung, theme: bkTheme, toeic: bkToeic, travel: bkTravel,
};

// 카테고리 이름으로 커버를 추측 (정확히 맞는 key 없으면 theme으로)
function guessCover(categoryName, language) {
  if (!categoryName) return language === 'ja' ? bkJlpt : bkTheme;
  const lower = (categoryName || '').toLowerCase();
  if (lower.includes('toeic') || lower.includes('토익')) return bkToeic;
  if (lower.includes('jlpt') || lower.includes('일본')) return bkJlpt;
  if (lower.includes('수능') || lower.includes('수험')) return bkSuneung;
  if (lower.includes('비즈') || lower.includes('biz') || lower.includes('비지')) return bkBiz;
  if (lower.includes('의') || lower.includes('medical')) return bkMedical;
  if (lower.includes('음식') || lower.includes('food')) return bkFood;
  if (lower.includes('여행') || lower.includes('travel')) return bkTravel;
  if (lower.includes('교육') || lower.includes('edu') || lower.includes('어린이') || lower.includes('초등')) return bkEdu;
  if (lower.includes('일상') || lower.includes('daily')) return bkDaily;
  if (lower.includes('시험') || lower.includes('exam') || lower.includes('수험')) return bkExam;
  if (lower.includes('기초') || lower.includes('basic')) return bkBasic;
  return language === 'ja' ? bkJlpt : bkTheme;
}

const CACHE_KEY = 'bookstore';
const PAGE_SIZE = 24;

// 앱 상점 카드 색상 톤 (ShopPage.jsx TONE 그대로)
const TONE = {
  toeic:   { face: '#FFF6DE', edge: '#EBCB86', base: '#F3DDA9', tag: '#F0A43A' },
  jlpt:    { face: '#F1ECFB', edge: '#C6B6E8', base: '#DCD1F2', tag: '#8E72D0' },
  exam:    { face: '#FDEAEC', edge: '#EDB3BA', base: '#F5CDD2', tag: '#E26D7C' },
  suneung: { face: '#FDEAEC', edge: '#EDB3BA', base: '#F5CDD2', tag: '#E26D7C' },
  biz:     { face: '#E7F6EE', edge: '#A9D6BC', base: '#C7E7D4', tag: '#55B07F' },
  default: { face: '#FFFBF0', edge: '#CDB89C', base: '#EEDDC2', tag: '#C99A5E' },
  ja:      { face: '#F1ECFB', edge: '#C6B6E8', base: '#DCD1F2', tag: '#8E72D0' },
};

function getTone(categoryName, language) {
  if (language === 'ja') return TONE.ja;
  const lower = (categoryName || '').toLowerCase();
  if (lower.includes('toeic') || lower.includes('토익')) return TONE.toeic;
  if (lower.includes('jlpt')) return TONE.jlpt;
  if (lower.includes('수능')) return TONE.suneung;
  if (lower.includes('시험') || lower.includes('exam')) return TONE.exam;
  if (lower.includes('비즈') || lower.includes('biz')) return TONE.biz;
  return TONE.default;
}

export default function BookstorePage({ onAuthError }) {
  const toast = useToast();
  const scrollRef = useRef(null);

  const [langFilter, setLangFilter] = useState('all');
  const [categories, setCategories] = useState(() => getList(CACHE_KEY)?.categories || []);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create');
  const [editing, setEditing] = useState(null);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fullRef = useRef(getList(CACHE_KEY)?.full || null);

  const handleError = useCallback((err, fallback) => {
    if (err instanceof ApiError && err.status === 401) { onAuthError?.(); return true; }
    toast.error(err?.message || fallback);
    return false;
  }, [onAuthError, toast]);

  const fetchPage = useCallback(async (page) => {
    if (page === 1 || !fullRef.current) {
      const [bs, ct] = await Promise.all([listBookstores(), getCategories()]);
      fullRef.current = bs?.data || [];
      const ctData = ct?.data || [];
      setCategories(ctData);
      setList(CACHE_KEY, { full: fullRef.current, categories: ctData });
    }
    const full = (fullRef.current || []).filter((b) => langFilter === 'all' || b.language === langFilter);
    const slice = full.slice(0, page * PAGE_SIZE);
    return { items: slice, hasMore: slice.length < full.length };
  }, [langFilter]);

  const {
    items: bookstores, initialLoading, loading, error,
    sentinelRef, replaceItems, reload, retry,
  } = useInfiniteList({
    cacheKey: CACHE_KEY,
    fetchPage,
    deps: { langFilter },
    onAuthError,
    onError: (e) => handleError(e, '데이터를 불러오지 못했습니다.'),
    scrollRef,
  });

  const categoryLabel = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(String(c.id), c.category));
    return map;
  }, [categories]);

  const total = (fullRef.current || []).length;
  const enCount = (fullRef.current || []).filter((b) => b.language !== 'ja').length;
  const jaCount = (fullRef.current || []).filter((b) => b.language === 'ja').length;

  const LANG_FILTERS = [
    { value: 'all', label: `전체 ${total}개` },
    { value: 'en', label: `영어 ${enCount}개` },
    { value: 'ja', label: `일본어 ${jaCount}개` },
  ];

  const openCreate = () => { setFormMode('create'); setEditing(null); setFormOpen(true); };
  const openEdit = (b) => { setFormMode('edit'); setEditing(b); setFormOpen(true); };
  const onSaved = () => { setFormOpen(false); setEditing(null); fullRef.current = null; reload(); };

  const confirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      const res = await deleteBookstore(confirmTarget.id);
      toast.success(res?.message || '삭제되었습니다.');
      const removedId = confirmTarget.id;
      setConfirmTarget(null);
      if (fullRef.current) {
        fullRef.current = fullRef.current.filter((b) => b.id !== removedId);
        setList(CACHE_KEY, { full: fullRef.current });
      }
      replaceItems((prev) => prev.filter((b) => b.id !== removedId));
    } catch (err) {
      if (!handleError(err, '삭제 중 오류가 발생했습니다.')) setConfirmTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const categoryOf = (b) => (b.category_id != null
    ? (categoryLabel.get(String(b.category_id)) || b.category_name || '')
    : (b.category || ''));

  return (
    <div className="h-full flex flex-col px-4 py-4 sm:px-8 sm:py-6 gap-3 sm:gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-layout-black">상점 관리</h1>
          <p className="text-sm text-layout-gray-400 mt-0.5">앱 상점에 표시되는 단어장 상품을 관리합니다.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-layout-gray-100 overflow-hidden">
            {LANG_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setLangFilter(f.value)}
                className={`px-3 py-1.5 text-xs font-semibold transition-colors ${langFilter === f.value ? 'bg-primary-main-600 text-white' : 'bg-white text-layout-gray-500 hover:bg-layout-gray-50'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <Button onClick={openCreate}>+ 상품 추가</Button>
        </div>
      </header>

      {initialLoading ? (
        <Spinner label="불러오는 중…" />
      ) : error && bookstores.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sm text-status-error-600">{error}</p>
          <Button variant="secondary" size="sm" onClick={retry}>다시 시도</Button>
        </div>
      ) : bookstores.length === 0 ? (
        <div className="bg-white border border-layout-gray-100 rounded-xl p-10 text-center text-sm text-layout-gray-300">
          등록된 상품이 없습니다.
        </div>
      ) : (
        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto thin-scroll -mx-1 px-1">
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {bookstores.map((b) => {
              const cat = categoryOf(b);
              const tone = getTone(cat, b.language);
              const cover = guessCover(cat, b.language);
              const hidden = b.hide !== 'N';
              const wordCount = b.word_count || 0;

              return (
                <li
                  key={b.id}
                  onClick={() => openEdit(b)}
                  className="group relative cursor-pointer select-none"
                  style={{ marginTop: 10 }}
                >
                  {/* 앱과 동일한 카드 두께 효과 */}
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 rounded-[18px]"
                    style={{ top: 4, background: tone.base, border: `2px solid ${tone.edge}` }}
                  />
                  {/* 카드 본체 */}
                  <span
                    className="relative flex items-center gap-3 overflow-hidden rounded-[18px] transition-transform duration-75 group-hover:-translate-y-[2px] group-active:translate-y-[2px]"
                    style={{ marginBottom: 4, padding: '10px 14px 10px 12px', background: tone.face, border: `2px solid ${tone.edge}`, minHeight: 88 }}
                  >
                    {/* 커버 이미지 */}
                    <span className="shrink-0 flex items-center justify-center" style={{ width: 56, height: 60 }}>
                      <img src={cover} alt="" draggable={false} className="w-[50px] object-contain select-none pointer-events-none" />
                    </span>

                    {/* 텍스트 */}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15.5px] font-bold text-layout-black leading-tight">{b.name}</span>
                      <span className="mt-[3px] text-[11.5px] text-layout-gray-400 font-medium">
                        총 {wordCount > 0 ? `${wordCount.toLocaleString()}단어` : '—'}
                        {hidden && <span className="ml-2 text-status-error-500">비공개</span>}
                      </span>
                      <span className="mt-[7px] flex items-center justify-between">
                        {/* 보석 가격 */}
                        <span className="flex items-center gap-[3px] text-[16px] font-semibold text-layout-black">
                          <img src={gemImg} alt="보석" className="w-[18px] h-[16px] object-contain" />
                          {b.gem ?? 0}
                        </span>
                        {/* 언어 태그 */}
                        {b.language === 'ja' && (
                          <span className="text-[10.5px] font-bold px-2 py-[2px] rounded-full text-white" style={{ background: tone.tag }}>
                            일본어
                          </span>
                        )}
                      </span>
                    </span>

                    {/* 삭제 버튼 (hover) */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setConfirmTarget(b); }}
                      className="absolute top-2 right-2 z-10 hidden group-hover:flex items-center justify-center w-7 h-7 rounded-full bg-white/90 text-status-error-600 hover:bg-white shadow-sm"
                      title="삭제"
                    >
                      <Trash size={15} weight="bold" />
                    </button>
                  </span>

                  {/* 카테고리 리본 태그 (앱과 동일하게 카드 왼쪽 위에 걸침) */}
                  {cat && cat !== '-' && (
                    <span
                      className="absolute flex items-center z-10"
                      style={{
                        left: 14, top: -10, height: 22, padding: '0 10px',
                        borderRadius: '8px 8px 8px 3px',
                        background: tone.tag,
                        boxShadow: '0 2px 0 rgba(90,58,46,.18)',
                        fontSize: 12.5, color: '#fff', fontWeight: 700,
                      }}
                    >
                      {cat}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          <div ref={sentinelRef} className="h-1" />
          {loading && bookstores.length > 0 && (
            <div className="py-3 text-center text-xs text-layout-gray-300">더 불러오는 중…</div>
          )}
        </div>
      )}

      <BookstoreFormModal
        open={formOpen}
        mode={formMode}
        initial={editing}
        categories={categories}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSaved={onSaved}
        onAuthError={onAuthError}
      />

      <ConfirmModal
        open={!!confirmTarget}
        title="상품 삭제"
        message={confirmTarget
          ? `"${confirmTarget.name}" 을(를) 삭제하시겠습니까?\n유저가 사용 중이면 삭제 대신 숨김 처리됩니다.`
          : ''}
        confirmText={deleting ? '삭제 중…' : '삭제'}
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setConfirmTarget(null)}
      />
    </div>
  );
}
