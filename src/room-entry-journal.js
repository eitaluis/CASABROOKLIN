const KEY = 'brooklyn.room.entry';
const LABELS = Object.freeze({
  dock: 'Doca', library: 'Biblioteca', hall: 'Grande Salão',
  training: 'Sala de Treinamento', bedroom: 'Quarto de Carter'
});
const MAX_AGE_MS = 8 * 60 * 60 * 1000;
const labelFor = room => Object.hasOwn(LABELS, room) ? LABELS[room] : null;

export function createRoomEntryJournal(storage, now = Date.now) {
  let previous = null, current = null;
  try {
    const record = JSON.parse(storage?.getItem(KEY) || 'null');
    const age = now() - record?.at;
    if (labelFor(record?.room) && Number.isFinite(age) && age >= 0 && age <= MAX_AGE_MS &&
        typeof record.stage === 'string' && typeof record.detail === 'string') previous = record;
  } catch {}
  function record(room, stage, detail = '') {
    if (!labelFor(room)) return;
    const message = String(detail).slice(0, 300);
    if (current?.room === room && current.stage === stage && current.detail === message) return;
    current = { room, stage, detail: message, at: now() };
    try { storage?.setItem(KEY, JSON.stringify(current)); } catch {}
  }
  function contextRestored(room) {
    record(room, 'context-restored');
  }
  function rendered(room, stats) {
    // One write per entry/restoration. Neither the render loop nor async model
    // fetches continuously hit synchronous sessionStorage.
    if (!current || (current.room === room && ['room-built', 'context-restored'].includes(current.stage))) {
      record(room, 'rendered', JSON.stringify(stats));
    }
  }
  return { previous, record, rendered, contextRestored, latest: () => current };
}

export function attachRoomRetry({ document, anchor, record, retry }) {
  if (!record || !labelFor(record.room)) return false;
  const enter = anchor;
  if (!enter) return false;
  const alert = document.createElement('p');
  alert.setAttribute('role', 'status');
  const reason = {
    'javascript-error': 'O jogo registrou um erro neste local.',
    'promise-rejection': 'O jogo registrou uma falha de carregamento neste local.',
    'webgl-context-lost': 'O navegador interrompeu os gráficos neste local.',
    'building-room': 'A última montagem do local não foi concluída.',
    'room-built': 'A última entrada não chegou ao primeiro quadro.'
  }[record.stage];
  alert.textContent = reason
    ? reason + ' Local: ' + labelFor(record.room) + '.'
    : 'Último local visitado: ' + labelFor(record.room) + '.';
  const button = document.createElement('button');
  button.id = 'retryLastRoom';
  button.type = 'button';
  button.textContent = 'Voltar para ' + labelFor(record.room);
  button.addEventListener('click', () => {
    if (retry(record.room) === false) return;
    alert.remove();
    button.remove();
  });
  enter.after(alert, button);
  return true;
}
