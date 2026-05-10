import { useState, useEffect, useCallback } from 'react';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, arrayMove, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { DragEndEvent } from '@dnd-kit/core';
import { PageHeader } from '../components/PageHeader';
import { ContributionChart } from '../components/ContributionChart';
import { TagChip } from '../components/TagChip';
import { useTags } from '../hooks/useTags';
import { getAnalytics, getGlobalReflections, updateSettings } from '../lib/api';
import { useSettings } from '../hooks/useSettings';
import type { AnalyticsData, GlobalReflection } from '../types';
import { IconSearch, IconClose } from '../components/Icons';

const RANGES = [
  { value: 7, label: '7d' },
  { value: 30, label: '30d' },
  { value: 90, label: '90d' },
  { value: 365, label: 'Year' },
] as const;

type RangeDays = 7 | 30 | 90 | 365;

const DEFAULT_CHART_ORDER = ['completion', 'buildVsBreak', 'byTag', 'dayOfWeek', 'ranking', 'aggregate'];

export default function AnalyticsPage() {
  const { settings, setSettings } = useSettings();
  const { tags } = useTags();

  const [range, setRange] = useState<RangeDays>(30);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartOrder, setChartOrder] = useState<string[]>(DEFAULT_CHART_ORDER);

  // Reflections feed state
  const [reflections, setReflections] = useState<GlobalReflection[]>([]);
  const [refLoading, setRefLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [refTags, setRefTags] = useState<string[]>([]);
  const [refType, setRefType] = useState<'' | 'BUILD' | 'BREAK'>('');
  const [includeArchived, setIncludeArchived] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  // Restore saved range + chart order from settings
  useEffect(() => {
    if (!settings) return;
    const f = settings.analyticsFilters as { range?: number } | null;
    if (f?.range && [7, 30, 90, 365].includes(f.range)) setRange(f.range as RangeDays);
    if (settings.pinnedGraphs?.length) {
      const pinned = settings.pinnedGraphs.filter(id => DEFAULT_CHART_ORDER.includes(id));
      const rest = DEFAULT_CHART_ORDER.filter(id => !pinned.includes(id));
      setChartOrder([...pinned, ...rest]);
    }
  }, [settings]);

  const loadAnalytics = useCallback(async (r: RangeDays) => {
    setLoading(true);
    try { setData(await getAnalytics(r)); } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAnalytics(range); }, [range, loadAnalytics]);

  const loadReflections = useCallback(async () => {
    setRefLoading(true);
    try {
      setReflections(await getGlobalReflections({ keyword, tags: refTags, type: refType, includeArchived }));
    } finally { setRefLoading(false); }
  }, [keyword, refTags, refType, includeArchived]);

  useEffect(() => { loadReflections(); }, [loadReflections]);

  async function changeRange(r: RangeDays) {
    setRange(r);
    const f = (settings?.analyticsFilters as object | null) ?? {};
    const updated = await updateSettings({ analyticsFilters: { ...f, range: r } });
    setSettings(updated);
  }

  async function handleChartDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = chartOrder.indexOf(active.id as string);
    const newIdx = chartOrder.indexOf(over.id as string);
    if (oldIdx === -1 || newIdx === -1) return;
    const newOrder = arrayMove(chartOrder, oldIdx, newIdx);
    setChartOrder(newOrder);
    const updated = await updateSettings({ pinnedGraphs: newOrder });
    setSettings(updated);
  }

  function toggleRefTag(id: string) {
    setRefTags(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  const avg = data
    ? Math.round((data.completionOverTime.reduce((s, d) => s + d.rate, 0) / Math.max(1, data.completionOverTime.length)) * 100)
    : 0;

  const charts: Record<string, React.ReactNode> = data ? {
    completion: (
      <SortableCard id="completion" title="Completion rate">
        <LineChart data={data.completionOverTime} range={range} />
      </SortableCard>
    ),
    buildVsBreak: (
      <SortableCard id="buildVsBreak" title="" noPad>
        <div style={{ display: 'flex', gap: 10 }}>
          <StatCard label="Build habits" rate={data.buildVsBreak.build.rate} days={data.buildVsBreak.build.habitDays} color="var(--accent)" />
          <StatCard label="Break habits" rate={data.buildVsBreak.break.rate} days={data.buildVsBreak.break.habitDays} color="var(--good)" />
        </div>
      </SortableCard>
    ),
    byTag: data.byTag.length > 0 ? (
      <SortableCard id="byTag" title="By tag">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.byTag.map(({ tag, rate }) => (
            <div key={tag.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 60, flexShrink: 0 }}><TagChip tag={tag} size="sm" /></div>
              <div style={{ flex: 1, height: 8, borderRadius: 4, background: 'var(--card-2)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.round(rate * 100)}%`, background: `var(--${tag.color})`, borderRadius: 4, transition: 'width .4s' }} />
              </div>
              <span style={{ fontSize: 13, color: 'var(--fg-2)', fontWeight: 500, minWidth: 36, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                {Math.round(rate * 100)}%
              </span>
            </div>
          ))}
        </div>
      </SortableCard>
    ) : null,
    dayOfWeek: (
      <SortableCard id="dayOfWeek" title="Strongest day">
        <DayHeatmap data={data.byDayOfWeek} />
      </SortableCard>
    ),
    ranking: (
      <SortableCard id="ranking" title="Habit ranking">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.ranking.map((h, i) => (
            <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--fg-4)', minWidth: 18, fontVariantNumeric: 'tabular-nums' }}>{i + 1}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.name}</div>
                <div style={{ height: 4, borderRadius: 2, background: 'var(--card-2)', marginTop: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.round(h.rate * 100)}%`, background: h.type === 'BUILD' ? 'var(--accent)' : 'var(--good)', borderRadius: 2, transition: 'width .4s' }} />
                </div>
              </div>
              <span style={{ fontSize: 12, color: 'var(--fg-3)', fontVariantNumeric: 'tabular-nums', minWidth: 32, textAlign: 'right' }}>
                {Math.round(h.rate * 100)}%
              </span>
            </div>
          ))}
        </div>
      </SortableCard>
    ),
    aggregate: (
      <SortableCard id="aggregate" title="All habits · Year">
        <ContributionChart history={data.aggregateHistory} type="BUILD" />
      </SortableCard>
    ),
  } : {};

  return (
    <div className="habits-app">
      <PageHeader title="Analytics" large />
      <div className="scroll">
        <div style={{ padding: '0 16px 32px', display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Range selector */}
          <div style={{ paddingTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: 'var(--fg-3)' }}>
              {loading ? '—' : `${avg}% avg this period`}
            </span>
            <div style={{ display: 'inline-flex', padding: 3, borderRadius: 11, background: 'var(--card-2)', border: '1px solid var(--hairline)' }}>
              {RANGES.map(({ value, label }) => (
                <button key={value} onClick={() => changeRange(value)} style={{
                  height: 30, padding: '0 12px', borderRadius: 8,
                  background: range === value ? 'var(--raised)' : 'transparent',
                  color: range === value ? 'var(--fg)' : 'var(--fg-3)',
                  fontSize: 13, fontWeight: 500,
                  boxShadow: range === value ? '0 1px 2px rgba(0,0,0,0.3)' : 'none',
                }}>{label}</button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--fg-3)', fontSize: 14 }}>Loading…</div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleChartDragEnd}>
              <SortableContext items={chartOrder.filter(id => charts[id])} strategy={verticalListSortingStrategy}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {chartOrder.map(id => charts[id] ?? null)}
                </div>
              </SortableContext>
            </DndContext>
          )}

          {/* Global reflections feed */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
            <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Reflections
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {/* Search */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--card-2)', borderRadius: 12, padding: '0 12px', height: 38, border: '1px solid var(--hairline)' }}>
                <IconSearch size={15} style={{ color: 'var(--fg-3)', flexShrink: 0 }} />
                <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Search reflections…" style={{ flex: 1, fontSize: 14, color: 'var(--fg)' }} />
                {keyword && <button onClick={() => setKeyword('')} style={{ color: 'var(--fg-3)' }}><IconClose size={15} /></button>}
              </div>

              {/* Tag filter */}
              {tags.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {tags.map(t => <TagChip key={t.id} tag={t} active={refTags.includes(t.id)} onClick={() => toggleRefTag(t.id)} />)}
                </div>
              )}

              {/* Type + archived */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['', 'BUILD', 'BREAK'] as const).map(v => (
                  <button key={v} onClick={() => setRefType(v)} style={{
                    height: 30, padding: '0 12px', borderRadius: 8, fontSize: 13, fontWeight: 500,
                    background: refType === v ? 'var(--accent-soft)' : 'var(--card-2)',
                    color: refType === v ? 'var(--accent)' : 'var(--fg-3)',
                    border: refType === v ? '1px solid var(--accent-line)' : '1px solid var(--hairline)',
                  }}>{v === '' ? 'All' : v === 'BUILD' ? '+ Build' : '− Break'}</button>
                ))}
                <button onClick={() => setIncludeArchived(v => !v)} style={{
                  height: 30, padding: '0 12px', borderRadius: 8, fontSize: 13, fontWeight: 500,
                  background: includeArchived ? 'var(--accent-soft)' : 'var(--card-2)',
                  color: includeArchived ? 'var(--accent)' : 'var(--fg-3)',
                  border: includeArchived ? '1px solid var(--accent-line)' : '1px solid var(--hairline)',
                }}>Archived</button>
              </div>
            </div>

            {refLoading ? (
              <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--fg-3)', fontSize: 13 }}>Loading…</div>
            ) : reflections.length === 0 ? (
              <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--fg-4)', fontSize: 13 }}>No reflections</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {reflections.map(r => (
                  <div key={r.id} style={{ background: 'var(--card)', borderRadius: 14, padding: '12px 14px', border: '1px solid var(--hairline)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.habit.name}</span>
                      {r.habit.archived && <span style={{ fontSize: 11, color: 'var(--fg-4)', flexShrink: 0 }}>archived</span>}
                      <span style={{ fontSize: 11.5, color: 'var(--fg-4)', flexShrink: 0 }}>
                        {new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' })}
                      </span>
                    </div>
                    <p style={{ fontSize: 13.5, color: 'var(--fg)', lineHeight: 1.5, margin: 0 }}>{r.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

// ─── Sortable chart card ──────────────────────────────────────────────────────

function SortableCard({ id, title, children, noPad }: {
  id: string;
  title: string;
  children: React.ReactNode;
  noPad?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      {noPad ? (
        <div {...attributes}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
            {title && <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>{title}</div>}
            <DragHandle listeners={listeners} />
          </div>
          {children}
        </div>
      ) : (
        <div {...attributes}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>{title}</div>
            <DragHandle listeners={listeners} />
          </div>
          <div style={{ background: 'var(--card)', borderRadius: 16, padding: '14px', border: '1px solid var(--hairline)' }}>
            {children}
          </div>
        </div>
      )}
    </div>
  );
}

function DragHandle({ listeners }: { listeners: ReturnType<typeof useSortable>['listeners'] }) {
  return (
    <div {...listeners} style={{ color: 'var(--fg-4)', cursor: 'grab', touchAction: 'none', padding: 4 }}>
      <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor">
        <rect y="0" width="14" height="1.5" rx="0.75" />
        <rect y="4.25" width="14" height="1.5" rx="0.75" />
        <rect y="8.5" width="14" height="1.5" rx="0.75" />
      </svg>
    </div>
  );
}

// ─── Chart components ─────────────────────────────────────────────────────────

function StatCard({ label, rate, days, color }: { label: string; rate: number; days: number; color: string }) {
  const pct = Math.round(rate * 100);
  return (
    <div style={{
      flex: 1, background: 'var(--card)', borderRadius: 16, padding: '14px 16px',
      border: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 6,
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ fontSize: 11, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.8, fontVariantNumeric: 'tabular-nums', color }}>{pct}%</div>
      <div style={{ fontSize: 12, color: 'var(--fg-4)' }}>{days} habit-days</div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, background: 'var(--card-2)' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, transition: 'width .4s' }} />
      </div>
    </div>
  );
}

function LineChart({ data, range }: { data: { date: string; rate: number }[]; range: number }) {
  if (data.length === 0) return null;
  const W = 320; const H = 80; const PAD = 4;

  const pts = data.map((d, i) => ({
    x: PAD + (i / Math.max(1, data.length - 1)) * (W - PAD * 2),
    y: H - PAD - d.rate * (H - PAD * 2),
  }));

  const area = [`M ${pts[0].x} ${H}`, ...pts.map(p => `L ${p.x} ${p.y}`), `L ${pts[pts.length - 1].x} ${H}`, 'Z'].join(' ');
  const line = [`M ${pts[0].x} ${pts[0].y}`, ...pts.slice(1).map(p => `L ${p.x} ${p.y}`)].join(' ');

  const tickEvery = range <= 7 ? 1 : range <= 30 ? 7 : range <= 90 ? 14 : 60;
  const ticks = data.filter((_, i) => i % tickEvery === 0 || i === data.length - 1).slice(0, 5);

  return (
    <div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ display: 'block', height: 80 }}>
        <defs>
          <linearGradient id="area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#area-grad)" />
        <path d={line} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
        <line x1={PAD} y1={H / 2} x2={W - PAD} y2={H / 2} stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        {ticks.map(d => (
          <span key={d.date} style={{ fontSize: 10, color: 'var(--fg-4)' }}>
            {new Date(d.date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        ))}
      </div>
    </div>
  );
}

function DayHeatmap({ data }: { data: { day: string; rate: number; count: number }[] }) {
  const DAY_LABELS: Record<string, string> = { MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat', SUN: 'Sun' };
  const max = Math.max(...data.map(d => d.rate), 0.01);

  return (
    <div style={{ display: 'flex', gap: 6 }}>
      {data.map(({ day, rate }) => {
        const intensity = rate / max;
        return (
          <div key={day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: '100%', paddingBottom: '100%', borderRadius: 8, position: 'relative',
              background: `color-mix(in oklab, var(--accent) ${Math.round(intensity * 80)}%, var(--card-2))`,
              border: '1px solid var(--hairline)',
            }}>
              <span style={{
                position: 'absolute', inset: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 600, color: intensity > 0.4 ? 'var(--fg)' : 'var(--fg-3)',
                fontVariantNumeric: 'tabular-nums',
              }}>{Math.round(rate * 100)}%</span>
            </div>
            <span style={{ fontSize: 10, color: 'var(--fg-4)' }}>{DAY_LABELS[day]}</span>
          </div>
        );
      })}
    </div>
  );
}
