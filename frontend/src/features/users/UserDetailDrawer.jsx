// 어드민 사용자 상세 — 1.2.0 기준. 프로필·단어현황·연속학습·학습기록만 표시.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaretDown, CaretRight, SealCheck } from '@phosphor-icons/react';
import { Drawer } from '@/components/ui/overlays';
import { Button, Card, Spinner, Tag } from '@/components/ui/primitives';
import { ApiError } from '@/lib/api';
import { getUserDetail, getUserHistory } from './api';
import {
  ART, StreakChip, StreakChipLegend, cellState, STREAK_LIT, RUN_CAPSULE_CLASS, litRuns,
} from './appArt';

const PLATFORM_LABEL = { ios: 'iOS', android: 'Android', web: '웹', unknown: '알 수 없음' };
const ACTIVITY_LABEL = { active: '활성', at_risk: '잠재 이탈', churned: '이탈' };
const ACTIVITY_TONE  = { active: 'green', at_risk: 'yellow', churned: 'red' };
const LOGIN_LABEL    = { google: 'Google', apple: 'Apple', other: '기타' };
const REAL_LABEL     = { real: '실사용자', pending: '판정 대기', no: '미전환' };
const REAL_TONE      = { real: 'green', pending: 'yellow', no: 'gray' };
const LANG_LABEL     = { en: '영어', ja: '일본어' };
const TEST_TYPE_LABEL = { plant: '새 씨앗 심기', quick: '농장 돌보기' };

const fmt = (n) => (typeof n === 'number' ? n.toLocaleString() : '—');
const dt = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const dur = (sec) => {
  if (sec == null) return '—';
  if (sec < 60) return `${sec}초`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}분 ${sec % 60}초`;
  return `${Math.floor(m / 60)}시간 ${m % 60}분`;
};

function Section({ title, desc, right, children }) {
  return (
    <Card className="p-4">
      <div className="flex items-start gap-2 mb-3">
        <div className="mr-auto">
          <h3 className="text-sm font-semibold text-layout-black">{title}</h3>
          {desc && <p className="text-[11px] text-layout-gray-300 mt-0.5">{desc}</p>}
        </div>
        {right}
      </div>
      {children}
    </Card>
  );
}

function KV({ label, children }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] text-layout-gray-300">{label}</div>
      <div className="text-sm text-layout-black truncate">{children}</div>
    </div>
  );
}

function StatBox({ label, value, sub, accent }) {
  return (
    <div className="flex flex-col items-center rounded-[14px] bg-layout-gray-50 px-3 py-3 text-center">
      <span className="text-[11px] text-layout-gray-400 mb-1">{label}</span>
      <span className={`text-[22px] font-extrabold tabular-nums leading-tight tracking-[-0.04em] ${accent || 'text-layout-black'}`}>{value}</span>
      {sub && <span className="text-[10.5px] text-layout-gray-300 mt-0.5">{sub}</span>}
    </div>
  );
}

function Profile({ p }) {
  return (
    <Section title="프로필">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {p.real && <Tag tone={REAL_TONE[p.real]}>{REAL_LABEL[p.real]}</Tag>}
        {p.activity_state && <Tag tone={ACTIVITY_TONE[p.activity_state]}>{ACTIVITY_LABEL[p.activity_state]}</Tag>}
        {p.excluded && <Tag tone="red">통계 제외 계정</Tag>}
        {p.app_deleted && <Tag tone="gray">앱 삭제 추정</Tag>}
      </div>

      {/* 주요 날짜·정보 */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3">
        <KV label="가입일">{dt(p.created_at)}</KV>
        <KV label="최근 접속">{dt(p.last_logged_at)}</KV>
        <KV label="마지막 학습일">{p.last_active || '—'}</KV>
        <KV label="플랫폼·앱 버전">{PLATFORM_LABEL[p.platform] || p.platform}{p.app_version ? ` ${p.app_version}` : ''}</KV>
        <KV label="로그인">{LOGIN_LABEL[p.login] || p.login}</KV>
        <KV label="학습 언어">{LANG_LABEL[p.learning_lang] || p.learning_lang}{p.multi_lang_enabled ? ' (다국어 켬)' : ''}</KV>
      </div>

      {/* 핵심 수치 */}
      <div className="mt-4 grid grid-cols-4 gap-2">
        <StatBox label="사용 일수" value={fmt(p.active_days)} sub="일" />
        <StatBox label="학습 일수" value={fmt(p.study_days)} sub="일" />
        <StatBox label="연속 학습" value={fmt(p.streak_current)} sub={`최고 ${fmt(p.streak_best)}일`} accent="text-secondary-yellow-600" />
        <StatBox label="보석" value={fmt(p.gem_cnt)} sub="개" accent="text-primary-main-600" />
      </div>

      <div className="mt-2.5 text-[11px] text-layout-gray-300">
        하루 새 씨앗 {fmt(p.daily_new_limit)}개 · 시간대 {p.timezone}
      </div>
    </Section>
  );
}

function WordSummary({ words, languages }) {
  const [lang, setLang] = useState(languages[0]);
  const w = words.by_lang?.[lang] || {};
  const books = words.books || [];
  const langBooks = books.filter((b) => b.language === lang || languages.length === 1);

  return (
    <Section
      title="단어 현황"
      right={languages.length > 1 && (
        <div className="flex gap-1">
          {languages.map((l) => (
            <Button key={l} size="sm" variant={l === lang ? 'primary' : 'secondary'} onClick={() => setLang(l)}>
              {LANG_LABEL[l] || l}
            </Button>
          ))}
        </div>
      )}
    >
      <div className="grid grid-cols-3 gap-2 mb-4">
        <StatBox label="전체 단어" value={fmt(w.total)} sub="개" />
        <StatBox label="오늘 복습" value={fmt(w.care_due_cnt)} sub="개 예정" />
        <StatBox label="남은 복습" value={fmt(w.care_left_cnt)} sub="개" />
      </div>

      {langBooks.length > 0 && (
        <>
          <div className="text-xs font-semibold text-layout-gray-400 mb-1.5">단어장 {langBooks.length}개</div>
          <ul className="space-y-1">
            {langBooks.map((b) => (
              <li key={b.id} className="flex items-center gap-2 rounded-lg border border-layout-gray-100 bg-white px-3 py-2 text-sm">
                {b.bookstore_id && <SealCheck size={14} weight="fill" className="shrink-0 text-secondary-blue-600" />}
                <span className="min-w-0 flex-1 truncate font-medium text-layout-black">{b.name}</span>
                {b.bookstore_id && <Tag tone="blue">서점</Tag>}
                {b.language !== 'en' && <Tag tone="gray">{LANG_LABEL[b.language] || b.language}</Tag>}
                <span className="shrink-0 tabular-nums text-layout-gray-400">{fmt(b.total)}단어</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {langBooks.length === 0 && (
        <p className="text-sm text-layout-gray-300 text-center py-2">단어장이 없습니다.</p>
      )}
    </Section>
  );
}

// ── 연속 학습 달력 ──
const CHIP = 24;
const CAP_H = 30;
const CELL_H = 52;
const CHIP_TOP = 19;
const CAP_TOP = CHIP_TOP - (CAP_H - CHIP) / 2;
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
const shiftDay = (y, m, d, off) => {
  const t = new Date(y, m - 1, d + off);
  return ymd(t.getFullYear(), t.getMonth() + 1, t.getDate());
};
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const Img = ({ src, size = 40, className = '' }) => (
  <img src={src} alt="" draggable={false} className={`select-none object-contain ${className}`} style={{ width: size, height: size }} />
);

function MonthCalendar({ year, month, byDate, today, windowStart }) {
  const cells = useMemo(() => {
    const firstDow = new Date(year, month - 1, 1).getDay();
    const days = new Date(year, month, 0).getDate();
    const rows = Math.ceil((firstDow + days) / 7);
    const litOn = (date) => date <= today && STREAK_LIT.has(cellState(byDate[date]));
    const out = [];
    for (let i = 0; i < rows * 7; i += 1) {
      const day = i - firstDow + 1;
      if (day < 1 || day > days) { out.push(null); continue; }
      const date = ymd(year, month, day);
      const isFuture = date > today;
      const outside = date < windowStart;
      const state = isFuture || outside ? 'miss' : cellState(byDate[date]);
      const lit = STREAK_LIT.has(state);
      out.push({
        day, date, state, isFuture, outside, isToday: date === today, info: byDate[date],
        bandLeft: lit && litOn(shiftDay(year, month, day, -1)),
        bandRight: lit && litOn(shiftDay(year, month, day, 1)),
      });
    }
    return out;
  }, [year, month, byDate, today, windowStart]);
  const lit = cells.filter((c) => c && (c.state === 'all' || c.state === 'part')).length;

  return (
    <div className="rounded-[14px] border border-layout-gray-100 bg-white px-2.5 pb-3 pt-3">
      <div className="flex items-baseline justify-center gap-[5px] pb-2.5 text-layout-black">
        <span className="text-[16px] font-extrabold tracking-[-0.03em]">{month}월</span>
        <span className="text-[11.5px] font-semibold text-layout-gray-300">{year}</span>
        <span className="ml-auto text-[11px] text-layout-gray-300">불꽃 {lit}일</span>
      </div>
      <div className="mb-[2px] grid grid-cols-7">
        {DOW.map((d) => <span key={d} className="text-center text-[10.5px] font-bold text-layout-gray-300">{d}</span>)}
      </div>
      <div className="flex flex-col gap-y-[2px]">
        {Array.from({ length: cells.length / 7 }).map((_, w) => {
          const week = cells.slice(w * 7, w * 7 + 7);
          const runs = litRuns(week, (c) => STREAK_LIT.has(c.state) && !c.isFuture);
          return (
            <div key={w} className="relative">
              {runs.map(([s, e]) => {
                const openLeft = s === 0 && week[s].bandLeft;
                const openRight = e === 6 && week[e].bandRight;
                const col = '(100% / 7)';
                return (
                  <span
                    key={`${s}-${e}`}
                    aria-hidden
                    className={`pointer-events-none absolute ${RUN_CAPSULE_CLASS} ${openLeft ? '' : 'rounded-l-full'} ${openRight ? '' : 'rounded-r-full'}`}
                    style={{
                      top: CAP_TOP, height: CAP_H,
                      left: openLeft ? '0px' : `calc(${col} * ${s + 0.5} - ${CAP_H / 2}px)`,
                      right: openRight ? '0px' : `calc(${col} * ${6 - e + 0.5} - ${CAP_H / 2}px)`,
                    }}
                  />
                );
              })}
              <div className="relative grid grid-cols-7">
                {week.map((c, j) => {
                  if (!c) return <span key={`e${w}-${j}`} style={{ height: CELL_H }} />;
                  const status = c.isFuture || c.outside ? 'upcoming' : (c.state === 'miss' ? (c.isToday ? 'today_empty' : 'none') : c.state);
                  let numClass = 'font-semibold text-layout-gray-400';
                  if (c.isToday) numClass = 'font-extrabold text-primary-main-600';
                  else if (c.isFuture || c.outside) numClass = 'font-semibold text-layout-gray-200';
                  else if (STREAK_LIT.has(c.state)) numClass = 'font-bold text-layout-black';
                  const i = c.info;
                  const tip = i
                    ? `${c.date} · 맞힌 단어 ${i.correct_cnt ?? 0}개${i.daily_mission_complete ? ' · 오늘 할 일 모두' : ''}${i.protected ? ' · 보호권' : ''}`
                    : c.date;
                  return (
                    <span key={c.date} title={tip} className="relative flex flex-col items-center" style={{ height: CELL_H }}>
                      <span className={`mt-[2px] h-[13px] text-[11px] leading-[13px] tabular-nums ${numClass}`}>{c.day}</span>
                      <span className="relative mt-1 flex"><StreakChip status={status} size={CHIP} /></span>
                      <span className="mt-[3px] flex h-1 justify-center">
                        {c.isToday && <i className="block h-1 w-1 rounded-full bg-primary-main-600" />}
                        {!c.isToday && i?.attended && !i?.qualified && !i?.protected && <i className="block h-1 w-1 rounded-full bg-layout-gray-300" />}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SHIELD_REASON = {
  WEEKLY_GRANT: '주간 지급', STREAK_REWARD: '연속 보상', GEM_PURCHASE: '보석 구매', SPENT: '사용',
  MIGRATION: '전환 보상', ADMIN_ADJUST: '관리자 조정', EVENT: '이벤트', STAGE_REWARD: '성장 보상',
};

function Streak({ s }) {
  const [showLogs, setShowLogs] = useState(false);
  const calendar = s.calendar || [];
  const byDate = useMemo(() => Object.fromEntries(calendar.map((d) => [d.date, d])), [calendar]);
  const windowStart = calendar.length ? calendar.reduce((a, d) => (d.date < a ? d.date : a), calendar[0].date) : s.today;
  const months = useMemo(() => {
    const set = new Set(calendar.map((d) => d.date.slice(0, 7)));
    set.add(s.today.slice(0, 7));
    return [...set].sort().reverse().map((ym) => ym.split('-').map(Number));
  }, [calendar, s.today]);
  const current = s.current || 0;
  const lit = current > 0 && !s.paused;
  const required = s.required ?? 5;

  return (
    <Section title="연속 학습 · 농장 방문 기록" desc={`날짜 기준 ${s.timezone}, 오늘 ${s.today}. 칸에 마우스를 올리면 그날 기록.`}>
      <div className="rounded-[16px] border border-layout-gray-100 bg-[linear-gradient(165deg,var(--secondary-yellow-100)_0%,var(--layout-white)_62%)] p-3.5">
        <div className="flex items-center gap-3.5">
          <span className="relative flex h-14 w-14 shrink-0 items-end justify-center">
            {lit && <span aria-hidden className="absolute -inset-2 rounded-full bg-[radial-gradient(circle,var(--secondary-yellow-400)_0%,transparent_66%)] opacity-50" />}
            <Img src={ART.flame} size={lit ? 52 : 42} className={`relative ${lit ? '' : 'opacity-55 grayscale'}`} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1 text-layout-black">
              <span className="text-[40px] font-extrabold leading-none tracking-[-0.05em] tabular-nums">{fmt(current)}</span>
              <span className="text-[15px] font-bold tracking-[-0.03em]">일 연속</span>
              {s.paused && <span className="ml-1 self-center rounded-full bg-primary-main-100 px-2 py-[3px] text-[10.5px] font-extrabold text-primary-main-600">멈춤</span>}
            </div>
            <p className="mt-[7px] text-[11.5px] font-semibold tracking-[-0.02em] text-layout-gray-400">
              오늘 <b className="font-extrabold text-layout-black">{fmt(s.today_correct)}/{required}개</b> 맞힘{s.today_done ? ' · 오늘 이어짐' : ''}
            </p>
          </div>
          <span className="shrink-0 self-start text-xs font-bold tabular-nums text-layout-gray-300">최고 {fmt(s.best)}일</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 rounded-xl bg-white/70 px-2.5 py-2">
            <Img src={ART.shield} size={30} className={s.shield_cnt ? '' : 'opacity-40 grayscale'} />
            <div>
              <div className="text-[11px] text-layout-gray-400">보유 보호권</div>
              <div className="text-sm font-extrabold tabular-nums text-layout-black">{fmt(s.shield_cnt)}개</div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/70 px-2.5 py-2">
            <span className={`flex h-[30px] w-[30px] items-center justify-center rounded-full ${RUN_CAPSULE_CLASS}`}><StreakChip status="shield" size={26} /></span>
            <div>
              <div className="text-[11px] text-layout-gray-400">보호권으로 이은 날</div>
              <div className="text-sm font-extrabold tabular-nums text-layout-black">{fmt(s.protected_days_cnt)}일</div>
            </div>
          </div>
        </div>
      </div>
      {(s.pause || s.earn_back || s.next_milestone) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {s.pause && <Tag tone="yellow">멈춤 · 빈 날 {s.pause.missed_days?.length ?? s.pause.needed}일 · 기한 {dt(s.pause.deadline)}</Tag>}
          {s.earn_back && <Tag tone="blue">다시 잇기 {s.earn_back.status === 'active' ? `${s.earn_back.days_done}/${s.earn_back.days_required}일` : '제안됨'}</Tag>}
          {s.next_milestone && <Tag tone="pink">다음 보상 {s.next_milestone.days}일 · {s.next_milestone.reward}</Tag>}
        </div>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {months.map(([y, m]) => (
          <MonthCalendar key={`${y}-${m}`} year={y} month={m} byDate={byDate} today={s.today} windowStart={windowStart} />
        ))}
      </div>
      <StreakChipLegend className="mt-3 px-0.5 text-[10.5px] font-semibold tracking-[-0.02em] text-layout-gray-300" />
      <p className="mt-1.5 px-0.5 text-[10.5px] text-layout-gray-300">
        한 띠로 이어진 날은 연속이 끊기지 않은 날. 칸 아래 회색 점은 학습했지만 {required}개를 못 채운 날.
      </p>
      <div className="mt-3 border-t border-layout-gray-100 pt-3">
        <button type="button" onClick={() => setShowLogs((v) => !v)} className="flex items-center gap-1.5 text-xs font-medium text-layout-gray-500 hover:text-layout-black">
          <Img src={ART.shield} size={16} /> 보호권 지급·사용 이력 {s.shield_logs?.length || 0}건 {showLogs ? '접기' : '보기'}
        </button>
        {showLogs && (
          <ul className="mt-2 space-y-1 text-xs">
            {(s.shield_logs || []).length === 0 && <li className="text-layout-gray-300">이력이 없습니다.</li>}
            {(s.shield_logs || []).map((l, i) => (
              <li key={i} className="flex gap-2">
                <span className="w-32 shrink-0 text-layout-gray-300 tabular-nums">{dt(l.created_at)}</span>
                <span className={`w-10 shrink-0 tabular-nums font-semibold ${l.amount < 0 ? 'text-status-error-600' : 'text-status-success-600'}`}>
                  {l.amount > 0 ? `+${l.amount}` : l.amount}
                </span>
                <span className="w-16 shrink-0 text-layout-gray-400">{SHIELD_REASON[l.reason] || l.reason}</span>
                <span className="min-w-0 truncate text-layout-gray-500">{l.description}</span>
                <span className="ml-auto shrink-0 text-layout-gray-300">잔액 {l.balance_after}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}

function History({ userId, total, handleErr, lang }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [includeEmpty, setIncludeEmpty] = useState(false);
  const sentinel = useRef(null);
  const busy = useRef(false);
  const gen = useRef(0);

  const loadMore = useCallback(async (reset = false) => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    const my = gen.current;
    const next = reset ? 1 : page + 1;
    try {
      const res = await getUserHistory(userId, { page: next, per_page: 30, include_empty: includeEmpty ? 1 : '' });
      if (my !== gen.current) return;
      const d = res?.data || { items: [], has_more: false };
      setItems((prev) => (reset ? d.items : [...prev, ...d.items]));
      setPage(next);
      setHasMore(!!d.has_more);
    } catch (e) {
      if (my !== gen.current) return;
      handleErr(e, '학습 기록을 불러오지 못했습니다.');
      setHasMore(false);
    } finally {
      if (my === gen.current) { busy.current = false; setLoading(false); }
    }
  }, [userId, page, includeEmpty, handleErr]);

  useEffect(() => { gen.current += 1; busy.current = false; setItems([]); setPage(0); setHasMore(true); setLoading(false); }, [userId, includeEmpty]);
  useEffect(() => { if (page === 0 && hasMore && !busy.current) loadMore(true); }, [page, hasMore, loadMore]);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return undefined;
    const io = new IntersectionObserver((entries) => { if (entries[0].isIntersecting && hasMore && page > 0) loadMore(); }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, page, loadMore]);

  const groups = useMemo(() => {
    const out = [];
    items.forEach((s) => {
      const last = out[out.length - 1];
      if (last && last.date === s.date_kst) last.rows.push(s);
      else out.push({ date: s.date_kst, rows: [s] });
    });
    return out;
  }, [items]);

  return (
    <Section
      title="날짜별 학습 기록"
      desc={`전체 ${fmt(total)}건 · 최근순`}
      right={(
        <label className="flex items-center gap-1 text-[11px] text-layout-gray-400">
          <input type="checkbox" checked={includeEmpty} onChange={(e) => setIncludeEmpty(e.target.checked)} />
          빈 세션 포함
        </label>
      )}
    >
      {groups.length === 0 && !loading && <p className="py-4 text-center text-sm text-layout-gray-300">학습 기록이 없습니다.</p>}
      <div className="space-y-3">
        {groups.map((g) => {
          const q = g.rows.reduce((a, r) => a + r.question_count, 0);
          const c = g.rows.reduce((a, r) => a + r.correct_count, 0);
          return (
            <div key={g.date}>
              <div className="mb-1 flex items-baseline gap-2 border-b border-layout-gray-100 pb-1">
                <span className="text-xs font-semibold text-layout-black">{g.date}</span>
                <span className="text-[11px] text-layout-gray-300">
                  {g.rows.length}회 · {fmt(q)}문제 · 정답률 {q ? Math.round((c * 100) / q) : '—'}%
                </span>
              </div>
              <ul className="divide-y divide-layout-gray-50">
                {g.rows.map((r) => (
                  <li key={r.id} className="flex items-center gap-2.5 py-2 text-xs text-layout-gray-500">
                    <span className="shrink-0 w-16 tabular-nums text-layout-gray-300">{dt(r.started_at).slice(11)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold text-layout-black">{TEST_TYPE_LABEL[r.test_type] || r.test_type}</span>
                      {!r.finished && <span className="ml-1.5 text-secondary-yellow-600">중단</span>}
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="font-semibold text-layout-black">{r.correct_count}/{r.question_count}문제 · {r.accuracy == null ? '—' : `${Math.round(r.accuracy)}%`}</span>
                      <span className="block text-layout-gray-400">{dur(r.duration_sec)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <div ref={sentinel} />
      {loading && <Spinner label="학습 기록을 불러오는 중…" className="py-4" />}
      {!loading && hasMore && page > 0 && (
        <div className="mt-2 flex justify-center"><Button size="sm" variant="secondary" onClick={() => loadMore()}>더 보기</Button></div>
      )}
    </Section>
  );
}

export default function UserDetailDrawer({ userId, title, onClose, onAuthError, toast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleErr = useCallback((e, fallback) => {
    if (e instanceof ApiError && e.status === 401) { onAuthError?.(); return; }
    toast?.error(e?.message || fallback);
  }, [onAuthError, toast]);

  useEffect(() => {
    if (!userId) return undefined;
    let alive = true;
    setLoading(true); setError(null); setData(null);
    getUserDetail(userId)
      .then((res) => { if (alive) setData(res?.data || null); })
      .catch((e) => {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 401) { onAuthError?.(); return; }
        setError(e?.message || '사용자 상세를 불러오지 못했습니다.');
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [userId, onAuthError]);

  if (!userId) return null;
  const p = data?.profile;
  return (
    <Drawer open onClose={onClose} subtitle="사용자 학습 기록" title={p ? `${p.name || ''} · ${p.email}` : (title || '사용자')}>
      {loading && <Spinner label="사용자 상세를 불러오는 중…" />}
      {error && <p className="py-8 text-center text-sm text-status-error-600">{error}</p>}
      {data && (
        <>
          <Profile p={data.profile} />
          <WordSummary words={data.words} languages={data.languages} />
          <Streak s={data.streak} />
          <History userId={userId} total={data.sessions_total} handleErr={handleErr} lang={data.profile?.learning_lang} />
        </>
      )}
    </Drawer>
  );
}
