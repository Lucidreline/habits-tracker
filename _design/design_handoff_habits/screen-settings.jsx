// screen-settings.jsx — Settings page.

function ScreenSettings({ state, dispatch }) {
  const { habits, tags } = state;
  const archived = habits.filter(h => h.archived);
  const [editingTag, setEditingTag] = React.useState(null);

  return (
    <div className="habits-app">
      <PageHeader title="Settings" large/>
      <div className="scroll">
        <div style={{ padding: '12px 16px 16px', display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* General */}
          <Section title="General">
            <Row label="Week starts on">
              <Segmented value="mon" onChange={() => {}}
                options={[
                  { value: 'sun', label: 'Sun' },
                  { value: 'mon', label: 'Mon' },
                ]}/>
            </Row>
            <Row label="Timezone display" hint="Used for streaks & day rollover">
              <span style={{ fontSize: 13.5, color: 'var(--fg-2)' }}>America / Los_Angeles</span>
            </Row>
          </Section>

          {/* Tag management */}
          <Section title={`Tags · ${tags.length}`} action={
            <button style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 500 }}>+ New</button>
          }>
            {tags.map((t, i) => (
              <TagRow key={t.id} tag={t} isLast={i === tags.length - 1}
                count={habits.filter(h => h.tags.includes(t.id)).length}
                onEdit={() => setEditingTag(editingTag === t.id ? null : t.id)}
                editing={editingTag === t.id}
                palette={state.palette}
                onRecolor={(c) => dispatch({ type: 'recolor-tag', id: t.id, color: c })}/>
            ))}
          </Section>

          {/* Archived habits */}
          <Section title={`Archived · ${archived.length}`}>
            {!archived.length && (
              <div style={{ padding: 14, color: 'var(--fg-3)', fontSize: 13.5 }}>
                Nothing archived yet.
              </div>
            )}
            {archived.map((h, i) => (
              <div key={h.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                borderBottom: i < archived.length - 1 ? '1px solid var(--hairline)' : 'none',
              }}>
                <TypeBadge type={h.type}/>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, color: 'var(--fg)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--fg-3)' }}>Best streak {h.bestStreak}d</div>
                </div>
                <button onClick={() => dispatch({ type: 'toggle-archive', id: h.id })}
                  style={{ fontSize: 12.5, color: 'var(--accent)', fontWeight: 500, padding: '6px 8px' }}>
                  Restore
                </button>
              </div>
            ))}
          </Section>

          <div style={{ textAlign: 'center', color: 'var(--fg-4)', fontSize: 11.5, marginTop: 6 }}>
            Habits · v1.0
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, action, children }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingLeft: 4 }}>
        <div style={{ fontSize: 11.5, color: 'var(--fg-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{title}</div>
        {action}
      </div>
      <div style={{ background: 'var(--card)', borderRadius: 14, border: '1px solid var(--hairline)', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

function Row({ label, hint, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderBottom: '1px solid var(--hairline)' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, color: 'var(--fg)' }}>{label}</div>
        {hint && <div style={{ fontSize: 11.5, color: 'var(--fg-3)', marginTop: 1 }}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function TagRow({ tag, count, isLast, onEdit, editing, palette, onRecolor }) {
  return (
    <div style={{ borderBottom: !isLast ? '1px solid var(--hairline)' : 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px' }}>
        <div style={{ width: 14, height: 14, borderRadius: 4, background: tag.color, flexShrink: 0 }}/>
        <div style={{ flex: 1, fontSize: 14 }}>{tag.name}</div>
        <span style={{ fontSize: 12, color: 'var(--fg-3)' }}>{count}</span>
        <button onClick={onEdit} style={{ color: 'var(--fg-3)', padding: 4 }}>
          {editing ? <IconClose size={15}/> : <IconEdit size={15}/>}
        </button>
      </div>
      {editing && (
        <div style={{ padding: '4px 14px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11.5, color: 'var(--fg-3)' }}>Recolor</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 5 }}>
            {palette.map(p => (
              <button key={p.id} onClick={() => onRecolor(p.color)}
                style={{
                  aspectRatio: '1', borderRadius: 6, background: p.color,
                  border: tag.color === p.color ? '2px solid var(--fg)' : '2px solid transparent',
                }}/>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button style={{ fontSize: 12.5, color: 'var(--bad)', fontWeight: 500, padding: '4px 0' }}>
              Delete tag
            </button>
            <button style={{ fontSize: 12.5, color: 'var(--fg-2)', padding: '4px 0' }}>
              Rename…
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

window.ScreenSettings = ScreenSettings;
