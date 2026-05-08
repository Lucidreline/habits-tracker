// screen-modal.jsx — Add/Edit habit sheet (slides up from bottom).

function HabitSheet({ state, dispatch, mode, habitId }) {
  const { habits, tags, palette } = state;
  const editing = mode === 'edit' && habitId;
  const existing = editing ? habits.find(h => h.id === habitId) : null;

  const [form, setForm] = React.useState(() => existing ? {
    name: existing.name,
    type: existing.type,
    description: existing.description,
    period: existing.schedule.period,
    target: existing.schedule.target,
    weekdays: existing.schedule.weekdays || [],
    tags: [...existing.tags],
    cue: existing.cue, craving: existing.craving, response: existing.response, reward: existing.reward,
  } : {
    name: '', type: 'good', description: '',
    period: 'day', target: 1, weekdays: [],
    tags: [], cue: '', craving: '', response: '', reward: '',
  });
  const [loopOpen, setLoopOpen] = React.useState(editing && existing.cue);
  const [tagInput, setTagInput] = React.useState('');
  const [creatingTag, setCreatingTag] = React.useState(false);
  const [newTagColor, setNewTagColor] = React.useState('var(--tag-sky)');

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const lockingWeekdays = form.weekdays.length > 0;
  const tagSuggestions = tags.filter(t =>
    t.name.toLowerCase().includes(tagInput.toLowerCase()) && !form.tags.includes(t.id)
  ).slice(0, 4);

  const canSave = form.name.trim().length > 0;

  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 100,
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
      animation: 'fade-in 0.2s ease-out',
    }}>
      <div onClick={() => dispatch({ type: 'close-modal' })}
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}/>
      <div style={{
        position: 'relative', maxHeight: '92%',
        background: 'var(--bg-2)',
        borderTopLeftRadius: 28, borderTopRightRadius: 28,
        animation: 'sheet-up 0.32s cubic-bezier(0.2, 0.8, 0.2, 1)',
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 -16px 40px rgba(0,0,0,0.4)',
      }}>
        <div style={{ padding: '8px 0', display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--hairline-2)' }}/>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '4px 16px 12px', borderBottom: '1px solid var(--hairline)',
        }}>
          <button onClick={() => dispatch({ type: 'close-modal' })}
            style={{ color: 'var(--fg-2)', fontSize: 15, padding: '6px 4px' }}>Cancel</button>
          <div style={{ fontSize: 15, fontWeight: 600 }}>{editing ? 'Edit habit' : 'New habit'}</div>
          <button disabled={!canSave}
            onClick={() => dispatch({ type: 'save-habit', form, editingId: editing ? habitId : null })}
            style={{
              color: canSave ? 'var(--accent)' : 'var(--fg-4)',
              fontSize: 15, fontWeight: 600, padding: '6px 4px',
            }}>Save</button>
        </div>

        <div style={{ overflowY: 'auto', padding: '14px 16px 28px', display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Name */}
          <Field label="Name" required>
            <input
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="What's the habit?"
              style={inputStyle}/>
          </Field>

          {/* Type */}
          <Field label="Type">
            <Segmented fill value={form.type} onChange={(v) => setField('type', v)}
              options={[
                { value: 'good', label: '+ Build' },
                { value: 'bad',  label: '− Break' },
              ]}/>
          </Field>

          {/* Description */}
          <Field label="Description" optional>
            <textarea
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              placeholder="A line or two of context"
              rows={2}
              style={{ ...inputStyle, resize: 'none', lineHeight: 1.4, paddingTop: 10, paddingBottom: 10 }}/>
          </Field>

          {/* Schedule */}
          <Field label="Schedule">
            <div style={{ background: 'var(--card)', borderRadius: 14, padding: 12, border: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <Sub label="Period">
                    <Segmented fill value={form.period} onChange={(v) => setField('period', v)}
                      options={[
                        { value: 'day',   label: 'Day' },
                        { value: 'week',  label: 'Week' },
                        { value: 'month', label: 'Month' },
                      ]}/>
                  </Sub>
                </div>
                <div style={{ width: 110 }}>
                  <Sub label="Target">
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      background: 'var(--input)', borderRadius: 11, padding: '4px',
                      border: '1px solid var(--hairline)', height: 38,
                    }}>
                      <button onClick={() => setField('target', Math.max(1, form.target - 1))}
                        style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--card-2)', color: 'var(--fg-2)' }}>−</button>
                      <div style={{ flex: 1, textAlign: 'center', fontWeight: 600, fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>{form.target}×</div>
                      <button onClick={() => setField('target', form.target + 1)}
                        style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--card-2)', color: 'var(--fg-2)' }}>+</button>
                    </div>
                  </Sub>
                </div>
              </div>

              {form.period === 'week' && (
                <Sub label={lockingWeekdays ? 'Locked to weekdays' : 'Lock to specific weekdays'}
                  hint={lockingWeekdays && form.target !== form.weekdays.length ? `Target auto-set to ${form.weekdays.length}` : (form.weekdays.length === 0 ? 'Or leave open — any days work' : null)}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => {
                      const on = form.weekdays.includes(d);
                      return (
                        <button key={d} onClick={() => {
                          const next = on ? form.weekdays.filter(x => x !== d) : [...form.weekdays, d];
                          setForm(f => ({ ...f, weekdays: next, target: next.length || f.target }));
                        }}
                        style={{
                          flex: 1, height: 36, borderRadius: 9,
                          background: on ? 'var(--accent-soft)' : 'var(--card-2)',
                          color: on ? 'var(--accent)' : 'var(--fg-2)',
                          border: on ? '1px solid var(--accent-line)' : '1px solid var(--hairline)',
                          fontSize: 11.5, fontWeight: 600,
                        }}>{d.slice(0,1)}</button>
                      );
                    })}
                  </div>
                </Sub>
              )}
            </div>
          </Field>

          {/* Tags */}
          <Field label="Tags">
            <div style={{ background: 'var(--card)', borderRadius: 14, padding: 12, border: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {form.tags.map(tid => {
                  const t = tags.find(x => x.id === tid);
                  if (!t) return null;
                  return (
                    <span key={tid} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '4px 6px 4px 10px', borderRadius: 999,
                      background: `color-mix(in oklab, ${t.color} 14%, transparent)`,
                      color: t.color, fontSize: 12.5, fontWeight: 500,
                    }}>
                      <span style={{ width: 5, height: 5, borderRadius: 5, background: t.color }}/>
                      {t.name}
                      <button onClick={() => setField('tags', form.tags.filter(x => x !== tid))}
                        style={{ marginLeft: 2, color: t.color, opacity: 0.7, padding: 2 }}>
                        <IconClose size={11}/>
                      </button>
                    </span>
                  );
                })}
                {!form.tags.length && <span style={{ color: 'var(--fg-4)', fontSize: 13 }}>None yet — add below.</span>}
              </div>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'var(--input)', borderRadius: 10, padding: '0 10px', height: 36,
                border: '1px solid var(--hairline)',
              }}>
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="Find or create a tag…"
                  style={{ flex: 1, fontSize: 13.5, color: 'var(--fg)' }}/>
                {tagInput && !tags.some(t => t.name.toLowerCase() === tagInput.toLowerCase()) && (
                  <button onClick={() => setCreatingTag(true)}
                    style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 500, padding: '0 4px' }}>
                    Create
                  </button>
                )}
              </div>
              {tagSuggestions.length > 0 && (
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {tagSuggestions.map(t => (
                    <TagChip key={t.id} tag={t} size="sm"
                      onClick={() => { setField('tags', [...form.tags, t.id]); setTagInput(''); }}/>
                  ))}
                </div>
              )}
              {creatingTag && (
                <div style={{ background: 'var(--input)', borderRadius: 12, padding: 12, border: '1px solid var(--hairline)' }}>
                  <div style={{ fontSize: 12, color: 'var(--fg-3)', marginBottom: 8 }}>Color for "{tagInput}"</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
                    {(state.palette).map(p => (
                      <button key={p.id} onClick={() => setNewTagColor(p.color)}
                        style={{
                          height: 28, borderRadius: 8, background: p.color,
                          border: newTagColor === p.color ? '2px solid var(--fg)' : '2px solid transparent',
                        }}/>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 10, justifyContent: 'flex-end' }}>
                    <button onClick={() => setCreatingTag(false)} style={{ fontSize: 13, color: 'var(--fg-3)', padding: '4px 8px' }}>Cancel</button>
                    <button onClick={() => {
                      const id = tagInput.toLowerCase().replace(/\s+/g, '-');
                      dispatch({ type: 'create-tag', tag: { id, name: tagInput, color: newTagColor } });
                      setField('tags', [...form.tags, id]);
                      setTagInput(''); setCreatingTag(false);
                    }} style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600, padding: '4px 8px' }}>Add</button>
                  </div>
                </div>
              )}
            </div>
          </Field>

          {/* Habit loop — collapsible */}
          <div>
            <button onClick={() => setLoopOpen(o => !o)}
              style={{
                width: '100%', padding: '12px 14px', borderRadius: 12,
                background: 'var(--card)', border: '1px solid var(--hairline)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>Habit loop <span style={{ color: 'var(--fg-3)', fontWeight: 400 }}>(optional)</span></div>
                <div style={{ fontSize: 11.5, color: 'var(--fg-3)', marginTop: 1 }}>Cue · Craving · Response · Reward</div>
              </div>
              <div style={{ color: 'var(--fg-3)', transform: loopOpen ? 'rotate(180deg)' : '', transition: 'transform .15s' }}>
                <IconChevronD size={17}/>
              </div>
            </button>
            {loopOpen && (
              <div style={{ padding: 12, marginTop: 8, background: 'var(--card)', borderRadius: 12, border: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  ['cue', 'Cue', 'When/where does it start?'],
                  ['craving', 'Craving', 'What do you actually want?'],
                  ['response', 'Response', 'What you do.'],
                  ['reward', 'Reward', 'What you get out of it.'],
                ].map(([k, label, ph]) => (
                  <Sub key={k} label={label}>
                    <input value={form[k]} onChange={(e) => setField(k, e.target.value)} placeholder={ph} style={inputStyle}/>
                  </Sub>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%', height: 40, borderRadius: 11, padding: '0 12px',
  background: 'var(--input)', color: 'var(--fg)', fontSize: 14.5,
  border: '1px solid var(--hairline)',
};

function Field({ label, required, optional, children }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500, marginBottom: 8, paddingLeft: 2, display: 'flex', gap: 6 }}>
        {label}
        {required && <span style={{ color: 'var(--bad)' }}>*</span>}
        {optional && <span style={{ color: 'var(--fg-4)', textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}>optional</span>}
      </div>
      {children}
    </div>
  );
}

function Sub({ label, hint, children }) {
  return (
    <div>
      <div style={{ fontSize: 11.5, color: 'var(--fg-3)', marginBottom: 6, paddingLeft: 2 }}>{label}</div>
      {children}
      {hint && <div style={{ fontSize: 11, color: 'var(--accent)', marginTop: 5, paddingLeft: 2 }}>{hint}</div>}
    </div>
  );
}

window.HabitSheet = HabitSheet;
