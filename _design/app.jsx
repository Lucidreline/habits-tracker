// app.jsx — Root habit tracker app (lives inside an iOS frame).
// Owns all state and routing. Renders one of: today / detail / analytics /
// settings, plus an optional add/edit sheet on top.

const { HABITS, TAGS, PALETTE, REFLECTIONS } = window.HABITS_DATA;

function reducer(state, action) {
  switch (action.type) {
    case 'set-tab':           return { ...state, tab: action.tab, detailId: null, modal: null };
    case 'set-search':        return { ...state, search: action.v };
    case 'toggle-tag':        return { ...state, activeTags: state.activeTags.includes(action.id)
                                ? state.activeTags.filter(t => t !== action.id)
                                : [...state.activeTags, action.id] };
    case 'toggle-today-only': return { ...state, todayOnly: !state.todayOnly };
    case 'toggle-archived':   return { ...state, showArchived: !state.showArchived };
    case 'toggle-favorite':   return { ...state, habits: state.habits.map(h => h.id === action.id ? { ...h, favorite: !h.favorite } : h) };
    case 'toggle-archive':    return { ...state, habits: state.habits.map(h => h.id === action.id ? { ...h, archived: !h.archived } : h), detailId: null };
    case 'check': {
      return { ...state, habits: state.habits.map(h => {
        if (h.id !== action.id) return h;
        if (h.type === 'good') {
          const target = h.todayTarget || 1;
          const next = Math.min(target, (h.todayProgress || 0) + 1);
          const wasIncomplete = (h.todayProgress || 0) < target;
          const nowComplete = next >= target;
          // bump streak when crossing into complete
          const streak = wasIncomplete && nowComplete ? h.streak + 1 : h.streak;
          return { ...h, todayProgress: next, streak };
        } else {
          const next = h.todayResult === 1 ? -1 : 1;
          return { ...h, todayResult: next, streak: next === 1 ? h.streak + (h.todayResult === 1 ? 0 : 1) : 0 };
        }
      }) };
    }
    case 'open-detail':       return { ...state, detailId: action.id };
    case 'close-detail':      return { ...state, detailId: null };
    case 'open-add':          return { ...state, modal: { mode: 'add' } };
    case 'open-edit':         return { ...state, modal: { mode: 'edit', habitId: action.id } };
    case 'close-modal':       return { ...state, modal: null };
    case 'add-reflection':    return { ...state, reflections: [
      { id: 'r-' + Date.now(), habitId: action.habitId, ts: new Date().toISOString().slice(0, 16), body: action.body },
      ...state.reflections,
    ] };
    case 'create-tag':        return { ...state, tags: [...state.tags, action.tag] };
    case 'recolor-tag':       return { ...state, tags: state.tags.map(t => t.id === action.id ? { ...t, color: action.color } : t) };
    case 'save-habit': {
      const f = action.form;
      if (action.editingId) {
        return { ...state, modal: null, habits: state.habits.map(h => h.id === action.editingId ? {
          ...h, name: f.name, type: f.type, description: f.description,
          schedule: { period: f.period, target: f.target, weekdays: f.weekdays.length ? f.weekdays : null },
          tags: f.tags, cue: f.cue, craving: f.craving, response: f.response, reward: f.reward,
        } : h) };
      } else {
        const id = 'h-' + Date.now();
        const newHabit = {
          id, name: f.name, type: f.type, description: f.description,
          schedule: { period: f.period, target: f.target, weekdays: f.weekdays.length ? f.weekdays : null },
          tags: f.tags, favorite: false, archived: false,
          cue: f.cue, craving: f.craving, response: f.response, reward: f.reward,
          todayProgress: 0, todayTarget: f.period === 'day' ? f.target : (f.period === 'week' && f.weekdays.length ? 1 : 0),
          todayResult: f.type === 'bad' ? null : undefined,
          streak: 0, bestStreak: 0,
          _hist: new Array(365).fill(null),
        };
        return { ...state, modal: null, habits: [newHabit, ...state.habits] };
      }
    }
    default: return state;
  }
}

function HabitApp({ initialTab = 'today', initialDetail = null, initialModal = null, fixedTab = false }) {
  const [state, dispatch] = React.useReducer(reducer, {
    habits: HABITS, tags: TAGS, palette: PALETTE, reflections: REFLECTIONS,
    tab: initialTab, detailId: initialDetail, modal: initialModal,
    search: '', activeTags: [], todayOnly: false, showArchived: false,
  });

  const tab = state.tab;
  const showDetail = !!state.detailId;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'var(--bg)' }}>
      {/* primary screen */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
        {tab === 'today'     && <ScreenMain      state={state} dispatch={dispatch}/>}
        {tab === 'analytics' && <ScreenAnalytics state={state} dispatch={dispatch}/>}
        {tab === 'settings'  && <ScreenSettings  state={state} dispatch={dispatch}/>}
        {!fixedTab && (
          <TabBar value={tab} onChange={(t) => dispatch({ type: 'set-tab', tab: t })}/>
        )}
      </div>

      {/* detail overlay */}
      {showDetail && (
        <div style={{
          position: 'absolute', inset: 0, background: 'var(--bg)',
          animation: 'slide-right .25s cubic-bezier(0.2, 0.8, 0.2, 1)',
          display: 'flex', flexDirection: 'column', zIndex: 50,
        }}>
          <ScreenDetail state={state} dispatch={dispatch} habitId={state.detailId}/>
        </div>
      )}

      {/* sheet modal */}
      {state.modal && (
        <HabitSheet state={state} dispatch={dispatch}
          mode={state.modal.mode}
          habitId={state.modal.habitId}/>
      )}
    </div>
  );
}

window.HabitApp = HabitApp;
