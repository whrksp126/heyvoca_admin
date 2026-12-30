// GA 이벤트 안내 — 마케팅·기획 팀원용. 어떤 GA 이벤트가 언제·어느 화면에서 찍히는지 한눈에.
// 데이터는 gaCatalog.js (정적). 실서비스 GA 코드가 바뀌면 그 파일을 같이 고친다.
import React, { useMemo, useState } from 'react';
import { MagnifyingGlass, Lightbulb } from '@phosphor-icons/react';
import { Card, Input, Tag } from '@/components/ui/primitives';
import { STREAMS, EVENTS, UPDATED_AT } from './gaCatalog';

const KIND = {
  auto: { label: '자동', tone: 'gray' },
  event: { label: '이벤트', tone: 'pink' },
  user: { label: '사용자 식별', tone: 'purple' },
};

function EventRow({ ev }) {
  const k = KIND[ev.kind] || KIND.event;
  return (
    <div className="px-5 py-4 border-t border-layout-gray-100 first:border-t-0 grid gap-3 lg:grid-cols-[220px_1fr_1fr]">
      <div className="space-y-1.5">
        <code className="text-sm font-bold text-layout-black break-all">{ev.name}</code>
        <div className="flex flex-wrap gap-1">
          <Tag tone={k.tone}>{k.label}</Tag>
          <Tag tone="blue">{ev.group}</Tag>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div>
          <div className="text-[11px] font-semibold text-layout-gray-300 mb-0.5">언제 찍히나</div>
          <div className="text-layout-black">{ev.when}</div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-layout-gray-300 mb-0.5">어느 화면</div>
          <div className="text-layout-gray-500">{ev.where}</div>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div className="text-[11px] font-semibold text-layout-gray-300">같이 오는 값 (파라미터)</div>
        {ev.params.length === 0 ? (
          <div className="text-layout-gray-300">없음</div>
        ) : (
          <ul className="space-y-1">
            {ev.params.map((p) => (
              <li key={p.key} className="flex gap-2">
                <code className="shrink-0 text-xs bg-layout-gray-50 border border-layout-gray-100 rounded px-1.5 py-0.5 text-layout-gray-500">{p.key}</code>
                <span className="text-layout-gray-500">{p.desc}</span>
              </li>
            ))}
          </ul>
        )}
        {ev.tip && (
          <div className="flex gap-1.5 text-xs text-secondary-yellow-600 bg-secondary-yellow-100 rounded-lg px-2.5 py-2">
            <Lightbulb size={14} weight="bold" className="shrink-0 mt-px" />
            <span>{ev.tip}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GaGuidePage() {
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();

  const byStream = useMemo(() => {
    const match = (ev) => !query || [ev.name, ev.group, ev.when, ev.where, ...ev.params.map((p) => p.key + p.desc)]
      .join(' ').toLowerCase().includes(query);
    return STREAMS.map((s) => ({ ...s, events: EVENTS.filter((e) => e.stream === s.key && match(e)) }));
  }, [query]);

  return (
    <div className="h-full overflow-y-auto">
    <div className="p-4 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[240px]">
          <h1 className="text-xl font-bold text-layout-black">GA 이벤트 안내</h1>
          <p className="text-sm text-layout-gray-400 mt-1">
            Google Analytics 에 어떤 이벤트가 언제·어느 화면에서 찍히는지 정리했습니다. 마지막 갱신 {UPDATED_AT}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-layout-gray-300" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이벤트·화면 검색 (예: 가입, 서점)" className="pl-9" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-layout-gray-400">
        <span className="flex items-center gap-1"><Tag tone="gray">자동</Tag> GA·Firebase 가 알아서 수집</span>
        <span className="flex items-center gap-1"><Tag tone="pink">이벤트</Tag> 우리가 직접 심은 행동 기록</span>
        <span className="flex items-center gap-1"><Tag tone="purple">사용자 식별</Tag> 같은 사람 묶기</span>
      </div>

      {byStream.map((s) => (
        <Card key={s.key} className={`overflow-hidden${s.archived ? ' opacity-60' : ''}`}>
          <div className="px-5 py-4 bg-layout-gray-50 border-b border-layout-gray-100">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-layout-black">{s.label}</h2>
              {s.archived && <Tag tone="gray">종료됨</Tag>}
              <code className="text-xs text-layout-gray-400">{s.gaId}</code>
            </div>
            <p className="text-sm text-layout-gray-400 mt-1">{s.desc}</p>
          </div>
          {s.events.length === 0 ? (
            <div className="px-5 py-6 text-sm text-layout-gray-300">검색 결과 없음</div>
          ) : (
            s.events.map((ev) => <EventRow key={s.key + ev.name} ev={ev} />)
          )}
        </Card>
      ))}
    </div>
    </div>
  );
}
