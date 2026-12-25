/**
 * The embedding demo: everything another app needs to show an avatar and let
 * an LLM drive it, in one page.
 *
 * @module
 */
import {
  AVATAR_STATES,
  connectRelay,
  DEFAULT_RELAY_PORT,
  defineVisAnimaElement,
  gesturesFor,
  type AvatarState,
  type CommandEventDetail,
  type SnapshotOptions,
} from '@vis-anima/player';

defineVisAnimaElement();

const avatar = document.querySelector('vis-anima') as HTMLElementTagNameMap['vis-anima'];

/**
 * Finds an element by id.
 *
 * @param id - Element id.
 * @returns The element.
 */
function byId<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const status = byId<HTMLParagraphElement>('status');

/** Refreshes everything that depends on the loaded model. */
function showModel(): void {
  const model = avatar.model;
  status.textContent = model
    ? `${avatar.meta.name ?? 'Model'}: ${model.parameters.length} parameters, ${model.meshes.length} meshes.`
    : 'No model loaded.';
  fillButtons(
    'expressions',
    ['neutral', ...(model?.expressions ?? []).map((e) => e.name)],
    (name) => avatar.send({ type: 'set_expression', name }),
  );
  fillButtons(
    'motions',
    [
      ...new Set([
        ...(model?.motions ?? []).map((m) => m.name),
        ...gesturesFor(avatar.abilities()),
      ]),
    ],
    (name) => avatar.send({ type: 'play_motion', name }),
  );
  fillButtons('states', [...AVATAR_STATES], (state) => (avatar.state = state as AvatarState));
  fillButtons('moods', [...DEMO_MOODS], (mood) => {
    avatar.mood = '';
    avatar.mood = mood;
  });
  byId('cues').textContent = avatar.cueInstructions();
  void showSnapshots();
  byId('tools').textContent = JSON.stringify(avatar.tools(), null, 2);
}

/**
 * Replaces a row of buttons.
 *
 * @param id - Container id.
 * @param names - One button per name.
 * @param onClick - Called with the clicked name.
 */
function fillButtons(id: string, names: string[], onClick: (name: string) => void): void {
  const container = byId(id);
  container.replaceChildren(
    ...names.map((name) => {
      const button = document.createElement('button');
      button.textContent = name;
      button.addEventListener('click', () => onClick(name));
      return button;
    }),
  );
}

/** Moods a companion app might track, for the mood buttons. */
export const DEMO_MOODS = [
  'thinking',
  'happy',
  'concerned',
  'curious',
  'focused',
  'sorry',
] as const;

/** A labelled snapshot to show. */
interface SnapshotCard {
  /** Caption. */
  label: string;
  /** What to photograph. */
  options: SnapshotOptions;
}

/** Shows face portraits of the model at rest, in each expression and while thinking. */
async function showSnapshots(): Promise<void> {
  const container = byId('snapshots');
  container.replaceChildren();
  if (!avatar.model) return;
  const cards: SnapshotCard[] = [
    { label: 'neutral', options: {} },
    ...(avatar.model.expressions?.map((e) => ({
      label: e.name,
      options: { expression: e.name },
    })) ?? []),
    { label: 'thinking', options: { mood: 'thinking' } },
    { label: 'concerned (mood)', options: { mood: 'concerned' } },
    { label: 'portrait', options: { framing: 'portrait' } },
  ];
  for (const card of cards) {
    const started = performance.now();
    const blob = await avatar.snapshot({ framing: 'face', width: 96, ...card.options });
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.src = URL.createObjectURL(blob);
    img.alt = card.label;
    img.title = `${card.label}: ${Math.round(performance.now() - started)} ms`;
    const caption = document.createElement('figcaption');
    caption.textContent = card.label;
    figure.append(img, caption);
    container.append(figure);
  }
}

avatar.addEventListener('load', showModel);
avatar.addEventListener('error', (e) => {
  status.textContent = `Could not load: ${String((e as unknown as CustomEvent).detail)}`;
});
avatar.addEventListener('command', (e) => {
  const { command, handled } = (e as CustomEvent<CommandEventDetail>).detail;
  const item = document.createElement('li');
  item.textContent = `${JSON.stringify(command)}${handled ? '' : ' (not handled)'}`;
  byId('log').prepend(item);
});

const query = new URLSearchParams(location.search);
// ?renderer=webgpu (or auto) picks the graphics API; WebGL2 otherwise.
const backend = query.get('renderer');
if (backend) avatar.setAttribute('renderer', backend);
const src = query.get('src');
if (src) avatar.setAttribute('src', src);

// ?overlay shows only the avatar, on a transparent background.
if (query.has('overlay')) {
  document.documentElement.classList.add('overlay');
  document.body.classList.add('overlay');
}

// ?relay connects to the MCP server, so an assistant running elsewhere can drive
// the avatar. `?relay` alone uses the default port.
const relay = query.get('relay');
if (relay !== null) {
  const url = relay || `ws://localhost:${DEFAULT_RELAY_PORT}`;
  const relayStatus = byId<HTMLParagraphElement>('relay-status');
  relayStatus.hidden = false;
  relayStatus.textContent = `Connecting to ${url}…`;
  connectRelay(avatar, url, {
    /**
     * Shows whether the server is connected.
     *
     * @param connected - True while connected.
     */
    onStatus: (connected) => {
      relayStatus.textContent = connected
        ? `Driven by the MCP server at ${url}.`
        : `Waiting for the MCP server at ${url}…`;
    },
  });
}

byId<HTMLInputElement>('open').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try {
    await avatar.loadAnima(new Uint8Array(await file.arrayBuffer()));
    showModel();
  } catch (error) {
    status.textContent = `Could not open ${file.name}: ${String(error)}`;
  }
});

// Look at the mouse, a few times a second rather than on every move.
let lastLook = 0;
window.addEventListener('pointermove', (e) => {
  if (!byId<HTMLInputElement>('follow').checked || e.timeStamp - lastLook < 100) return;
  lastLook = e.timeStamp;
  // A full figure: the eyes are near the top of the box.
  avatar.lookAt({ x: e.clientX, y: e.clientY }, { eyeHeight: 0.15 });
});

const spoken = byId<HTMLParagraphElement>('spoken');
byId<HTMLFormElement>('speak').addEventListener('submit', (e) => {
  e.preventDefault();
  spoken.textContent = '';
  void avatar.speak(byId<HTMLInputElement>('speech').value);
});

// Feed the text in small random chunks, as an LLM stream would arrive, and
// show the cleaned text that a chat bubble (or text-to-speech) would get.
byId('stream').addEventListener('click', () => {
  const text = byId<HTMLInputElement>('speech').value;
  avatar.state = 'thinking';
  spoken.textContent = '';
  setTimeout(() => {
    const reply = avatar.reply();
    let at = 0;
    const timer = setInterval(() => {
      const size = 2 + Math.floor(Math.random() * 6);
      spoken.textContent += reply.push(text.slice(at, at + size));
      at += size;
      if (at >= text.length) {
        clearInterval(timer);
        spoken.textContent += reply.end().text;
      }
    }, 120);
  }, 1200);
});

const audio = byId<HTMLAudioElement>('audio');
let audioAttached = false;
byId<HTMLInputElement>('audio-file').addEventListener('change', (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  audio.src = URL.createObjectURL(file);
  // An <audio> element can only be attached once; it stays attached for later files.
  if (!audioAttached) {
    avatar.attachAudio(audio);
    audioAttached = true;
  }
  void audio.play();
});

byId<HTMLFormElement>('command').addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    avatar.send(JSON.parse(byId<HTMLTextAreaElement>('command-json').value));
  } catch (error) {
    status.textContent = String(error);
  }
});

showModel();
