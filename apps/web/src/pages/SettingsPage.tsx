import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../hooks/useSettings';
import { useTags } from '../hooks/useTags';
import { useHabits } from '../hooks/useHabits';
import { updateSettings, updateTag, deleteTag, createTag, archiveHabit, mergeTag } from '../lib/api';
import { PageHeader } from '../components/PageHeader';
import { IconEdit, IconTrash } from '../components/Icons';
import { requestNotificationPermission } from '../hooks/useNotifications';
import type { Tag, Weekday } from '../types';

const TAG_COLORS = [
  'tag-rose', 'tag-pink', 'tag-magenta', 'tag-violet', 'tag-indigo',
  'tag-blue', 'tag-sky', 'tag-cyan', 'tag-teal', 'tag-green', 'tag-lime', 'tag-olive',
];

export default function SettingsPage() {
  const { settings, setSettings } = useSettings();
  const { tags, setTags } = useTags();
  const { habits, refresh: refreshHabits } = useHabits();
  const navigate = useNavigate();

  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('tag-sky');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('tag-sky');
  const [showNewColorPicker, setShowNewColorPicker] = useState(false);
  const [mergingTag, setMergingTag] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission>(
    'Notification' in window ? Notification.permission : 'denied'
  );
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState('');

  const archivedHabits = habits.filter(h => h.archived);

  function downloadExport(format: 'json' | 'csv') {
    const a = document.createElement('a');
    a.href = `/api/export?format=${format}`;
    a.click();
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!confirm(`Import "${file.name}"? This will REPLACE all current habits and data.`)) return;
    setImporting(true);
    setImportMsg('');
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? 'Import failed');
      setImportMsg(`Imported ${result.habits} habits successfully.`);
      refreshHabits();
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  }

  async function enableNotifications() {
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
  }

  async function handleWeekStart(v: Weekday) {
    const updated = await updateSettings({ weekStartsOn: v });
    setSettings(updated);
  }

  function startEditTag(tag: Tag) {
    setEditingTag(tag.id);
    setTagName(tag.name);
    setTagColor(tag.color);
    setShowColorPicker(false);
  }

  async function saveTag() {
    if (!editingTag || !tagName.trim()) return;
    const updated = await updateTag(editingTag, { name: tagName.trim(), color: tagColor });
    setTags(prev => prev.map(t => t.id === editingTag ? { ...t, ...updated } : t));
    setEditingTag(null);
  }

  async function handleDeleteTag(id: string) {
    if (!confirm('Delete this tag? It will be removed from all habits.')) return;
    await deleteTag(id);
    setTags(prev => prev.filter(t => t.id !== id));
  }

  async function handleCreateTag() {
    if (!newTagName.trim()) return;
    const tag = await createTag(newTagName.trim(), newTagColor);
    setTags(prev => [...prev, tag]);
    setNewTagName('');
    setNewTagColor('tag-sky');
  }

  async function handleUnarchive(habitId: string) {
    await archiveHabit(habitId);
    refreshHabits();
  }

  async function handleMergeTag(sourceId: string, intoId: string) {
    if (!confirm('Merge this tag? The source tag will be deleted and its habits reassigned to the target.')) return;
    const updated = await mergeTag(sourceId, intoId);
    setTags(prev => prev.filter(t => t.id !== sourceId).map(t => t.id === intoId ? { ...t, ...updated } : t));
    setMergingTag(null);
  }

  return (
    <div className="habits-app">
      <PageHeader title="Settings" large />
      <div className="scroll">
        <div style={{ padding: '0 16px 24px', display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* General */}
          <Section title="General">
            <RowItem label="Week starts on">
              <div style={{ display: 'inline-flex', padding: 3, borderRadius: 10, background: 'var(--card-2)', border: '1px solid var(--hairline)' }}>
                {(['MON', 'SUN'] as Weekday[]).map(d => (
                  <button key={d} onClick={() => handleWeekStart(d)} style={{
                    height: 30, padding: '0 12px', borderRadius: 7,
                    background: settings?.weekStartsOn === d ? 'var(--raised)' : 'transparent',
                    color: settings?.weekStartsOn === d ? 'var(--fg)' : 'var(--fg-3)',
                    fontSize: 13, fontWeight: 500,
                  }}>{d === 'MON' ? 'Mon' : 'Sun'}</button>
                ))}
              </div>
            </RowItem>
            <RowItem label="Timezone">
              <span style={{ fontSize: 13, color: 'var(--fg-3)' }}>America/Los_Angeles</span>
            </RowItem>
          </Section>

          {/* Tags */}
          <Section title="Tags">
            {/* New tag */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowNewColorPicker(v => !v)} style={{
                  width: 36, height: 36, borderRadius: 8,
                  background: `var(--${newTagColor})`,
                  border: '2px solid rgba(255,255,255,0.2)',
                  flexShrink: 0,
                }} />
                {showNewColorPicker && (
                  <div style={{
                    position: 'absolute', top: 40, left: 0, zIndex: 10,
                    background: 'var(--card-2)', borderRadius: 12, padding: 8,
                    border: '1px solid var(--hairline)', display: 'flex', gap: 4, flexWrap: 'wrap', width: 180,
                    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                  }}>
                    {TAG_COLORS.map(c => (
                      <button key={c} onClick={() => { setNewTagColor(c); setShowNewColorPicker(false); }} style={{
                        width: 28, height: 28, borderRadius: 6, background: `var(--${c})`,
                        border: newTagColor === c ? '2px solid rgba(255,255,255,0.7)' : '2px solid transparent',
                      }} />
                    ))}
                  </div>
                )}
              </div>
              <input
                value={newTagName}
                onChange={e => setNewTagName(e.target.value)}
                placeholder="New tag name"
                onKeyDown={e => e.key === 'Enter' && handleCreateTag()}
                style={{
                  flex: 1, background: 'var(--input)', borderRadius: 10, padding: '0 12px',
                  fontSize: 14, border: '1px solid var(--hairline)', height: 36, color: 'var(--fg)',
                }}
              />
              <button onClick={handleCreateTag} disabled={!newTagName.trim()} style={{
                height: 36, padding: '0 14px', borderRadius: 10,
                background: newTagName.trim() ? 'var(--accent)' : 'var(--card-2)',
                color: newTagName.trim() ? '#0E1A24' : 'var(--fg-3)',
                fontSize: 13, fontWeight: 600, flexShrink: 0,
              }}>Add</button>
            </div>

            {/* Tag list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {tags.map(tag => (
                <div key={tag.id} style={{
                  background: 'var(--card-2)', borderRadius: 12, padding: '10px 12px',
                  border: '1px solid var(--hairline)',
                }}>
                  {editingTag === tag.id ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <div style={{ position: 'relative' }}>
                          <button onClick={() => setShowColorPicker(v => !v)} style={{
                            width: 32, height: 32, borderRadius: 7,
                            background: `var(--${tagColor})`,
                            border: '2px solid rgba(255,255,255,0.2)',
                          }} />
                          {showColorPicker && (
                            <div style={{
                              position: 'absolute', top: 36, left: 0, zIndex: 10,
                              background: 'var(--card-2)', borderRadius: 12, padding: 8,
                              border: '1px solid var(--hairline)', display: 'flex', gap: 4, flexWrap: 'wrap', width: 180,
                              boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                            }}>
                              {TAG_COLORS.map(c => (
                                <button key={c} onClick={() => { setTagColor(c); setShowColorPicker(false); }} style={{
                                  width: 28, height: 28, borderRadius: 6, background: `var(--${c})`,
                                  border: tagColor === c ? '2px solid rgba(255,255,255,0.7)' : '2px solid transparent',
                                }} />
                              ))}
                            </div>
                          )}
                        </div>
                        <input
                          autoFocus
                          value={tagName}
                          onChange={e => setTagName(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && saveTag()}
                          style={{
                            flex: 1, background: 'var(--input)', borderRadius: 8, padding: '6px 10px',
                            fontSize: 14, border: '1px solid var(--hairline)', color: 'var(--fg)',
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
                        <button onClick={() => setMergingTag(v => v === tag.id ? null : tag.id)} style={{
                          fontSize: 12, color: 'var(--fg-3)', padding: '4px 8px',
                          background: mergingTag === tag.id ? 'var(--card-2)' : 'transparent',
                          borderRadius: 6, border: '1px solid var(--hairline)',
                        }}>Merge into…</button>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button onClick={() => { setEditingTag(null); setMergingTag(null); }} style={{ fontSize: 13, color: 'var(--fg-3)', padding: '4px 10px' }}>Cancel</button>
                          <button onClick={saveTag} style={{
                            fontSize: 13, fontWeight: 600, color: 'var(--accent)',
                            padding: '4px 10px', background: 'var(--accent-soft)', borderRadius: 6,
                          }}>Save</button>
                        </div>
                      </div>
                      {mergingTag === tag.id && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ fontSize: 11, color: 'var(--fg-4)', marginBottom: 2 }}>Select target tag:</div>
                          {tags.filter(t => t.id !== tag.id).map(t => (
                            <button key={t.id} onClick={() => handleMergeTag(tag.id, t.id)} style={{
                              display: 'flex', alignItems: 'center', gap: 8,
                              padding: '6px 8px', borderRadius: 8, background: 'var(--input)',
                              border: '1px solid var(--hairline)', textAlign: 'left',
                            }}>
                              <span style={{ width: 10, height: 10, borderRadius: 10, background: `var(--${t.color})`, flexShrink: 0 }} />
                              <span style={{ fontSize: 13 }}>{t.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{
                        width: 10, height: 10, borderRadius: 10,
                        background: `var(--${tag.color})`, flexShrink: 0,
                      }} />
                      <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{tag.name}</span>
                      <span style={{ fontSize: 12, color: 'var(--fg-4)' }}>{tag.usageCount ?? 0}</span>
                      <button onClick={() => startEditTag(tag)} style={{ color: 'var(--fg-3)', padding: 4 }}>
                        <IconEdit size={15} />
                      </button>
                      <button onClick={() => handleDeleteTag(tag.id)} style={{ color: 'var(--fg-3)', padding: 4 }}>
                        <IconTrash size={15} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {tags.length === 0 && (
                <div style={{ fontSize: 13, color: 'var(--fg-4)', textAlign: 'center', padding: '12px 0' }}>No tags yet</div>
              )}
            </div>
          </Section>

          {/* Notifications */}
          {'Notification' in window && (
            <Section title="Notifications">
              <RowItem label="Permission">
                {notifPerm === 'granted' ? (
                  <span style={{ fontSize: 13, color: 'var(--good)' }}>Enabled</span>
                ) : notifPerm === 'denied' ? (
                  <span style={{ fontSize: 13, color: 'var(--fg-3)' }}>Blocked in browser</span>
                ) : (
                  <button onClick={enableNotifications} style={{
                    height: 30, padding: '0 14px', borderRadius: 8,
                    background: 'var(--accent)', color: '#0E1A24',
                    fontSize: 13, fontWeight: 600,
                  }}>Enable</button>
                )}
              </RowItem>
              <div style={{ padding: '8px 16px 12px', borderTop: '1px solid var(--hairline)' }}>
                <p style={{ fontSize: 12, color: 'var(--fg-4)', margin: 0, lineHeight: 1.5 }}>
                  Set a reminder time per habit in the habit editor. You'll be notified at that time if the habit isn't finished for the day.
                </p>
              </div>
            </Section>
          )}

          {/* Export / Import */}
          <Section title="Export &amp; import">
            <RowItem label="Full backup (JSON)">
              <button onClick={() => downloadExport('json')} style={{
                height: 30, padding: '0 14px', borderRadius: 8,
                background: 'var(--card-2)', border: '1px solid var(--hairline)',
                color: 'var(--fg-2)', fontSize: 13, fontWeight: 500,
              }}>Download</button>
            </RowItem>
            <RowItem label="Check log (CSV)">
              <button onClick={() => downloadExport('csv')} style={{
                height: 30, padding: '0 14px', borderRadius: 8,
                background: 'var(--card-2)', border: '1px solid var(--hairline)',
                color: 'var(--fg-2)', fontSize: 13, fontWeight: 500,
              }}>Download</button>
            </RowItem>
            <RowItem label="Import from JSON">
              <label style={{
                height: 30, padding: '0 14px', borderRadius: 8,
                background: importing ? 'var(--card-2)' : 'var(--accent-soft)',
                border: '1px solid var(--accent-line)',
                color: importing ? 'var(--fg-3)' : 'var(--accent)',
                fontSize: 13, fontWeight: 500,
                display: 'flex', alignItems: 'center', cursor: importing ? 'default' : 'pointer',
              }}>
                {importing ? 'Importing…' : 'Upload'}
                <input type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} disabled={importing} />
              </label>
            </RowItem>
            {importMsg && (
              <div style={{
                padding: '8px 16px 10px', fontSize: 13,
                color: importMsg.includes('successfully') ? 'var(--good)' : 'var(--bad)',
              }}>{importMsg}</div>
            )}
          </Section>

          {/* Archived habits */}
          <Section title="Archived habits">
            {archivedHabits.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--fg-4)', textAlign: 'center', padding: '12px 0' }}>No archived habits</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {archivedHabits.map(h => (
                  <div key={h.id} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: 'var(--card-2)', borderRadius: 12, padding: '10px 12px',
                    border: '1px solid var(--hairline)',
                  }}>
                    <span style={{ flex: 1, fontSize: 14, color: 'var(--fg-2)' }}>{h.name}</span>
                    <button onClick={() => navigate(`/habits/${h.id}`)} style={{ color: 'var(--fg-3)', fontSize: 12, padding: '4px 8px' }}>
                      View
                    </button>
                    <button onClick={() => handleUnarchive(h.id)} style={{
                      color: 'var(--accent)', fontSize: 12, fontWeight: 600,
                      padding: '4px 10px', background: 'var(--accent-soft)', borderRadius: 6,
                    }}>
                      Unarchive
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Section>

        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {title}
      </div>
      <div style={{ background: 'var(--card)', borderRadius: 16, padding: '4px 0', border: '1px solid var(--hairline)' }}>
        {children}
      </div>
    </div>
  );
}

function RowItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '12px 16px', borderBottom: '1px solid var(--hairline)',
    }}>
      <span style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
      {children}
    </div>
  );
}
