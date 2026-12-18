// Short synthesized cues keep live games readable without competing with other audio.
const cues = {
  select: [[0, 630, 540, .038, .016]],
  deselect: [[0, 440, 380, .032, .009]],
  move: [[0, 490, 245, .075, .033]],
  capture: [[0, 310, 135, .095, .037], [.018, 490, 280, .065, .014]],
  castle: [[0, 445, 250, .075, .025], [.07, 390, 205, .07, .02]],
  drop: [[0, 540, 280, .084, .028]],
  check: [[0, 440, 315, .065, .025], [.06, 610, 560, .076, .018]],
  promote: [[0, 390, 510, .085, .02], [.06, 640, 740, .11, .016]],
  transform: [[0, 360, 720, .13, .024]],
  laser: [[0, 860, 180, .16, .028], [.055, 320, 135, .11, .02]],
  finish: [[0, 392, 392, .12, .024], [.08, 523, 523, .17, .019]]
};
let context;
export function unlockBoardAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    context ||= new Audio();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch {}
}

export function playBoardCue(type) {
  if (context?.state !== 'running') return;
  const start = context.currentTime;
  for (const [delay, from, to, duration, volume] of cues[type] || cues.move) {
    const time = start + delay, oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
}

const pieceAt = (board, square, custom) => square == null ? null : board?.querySelector(
  custom ? `[data-custom-square="${square}"] .custom-piece` : `[data-piece="${square}"]`);
const squareAt = (board, square, custom) => square == null ? null : board?.querySelector(
  custom ? `[data-custom-square="${square}"]` : `[data-square="${square}"], [data-watch-square="${square}"]`);
const moving = new WeakMap();

function glide(piece, origin, duration) {
  if (!piece) return;
  moving.get(piece)?.cancel();
  const target = piece.getBoundingClientRect();
  const frames = origin ? [
    {translate: `${origin.left-target.left}px ${origin.top-target.top}px`},
    {translate: '0px 0px'}
  ] : [{opacity: .48, scale: .86}, {opacity: 1, scale: 1}];
  moving.set(piece, piece.animate(frames, {duration, easing: 'cubic-bezier(.2,.78,.25,1)'}));
}

export function prepareBoardEffect(root, before, after, {animate, sound, duration}) {
  if (!before || before.key !== after.key) return null;
  const board = root.querySelector(after.selector);
  const changed = after.stamp !== before.stamp;
  const move = changed ? after.move : null;
  const contiguous = after.ply == null || before.ply == null || after.ply - before.ply === 1;
  const transfers = move ? [{from: move.from, to: move.to}, ...(move.rook ? [move.rook] : [])] : [];
  const origins = animate && contiguous && before.orientation === after.orientation
    ? transfers.map(({from}) => pieceAt(board, from, after.custom)?.getBoundingClientRect()) : [];
  const previousSelection = before.selection;
  const selectionChanged = previousSelection !== after.selection;
  const finished = !before.result && after.result;
  const effect = after.laser?.id !== before.laser?.id ? after.laser : null;
  const lift = animate && selectionChanged && previousSelection != null && board?.matches('[data-iso-board]')
    ? pieceAt(board, previousSelection, false)?.getBoundingClientRect() : null;

  return (laserEffect) => {
    const nextBoard = root.querySelector(after.selector);
    if (animate && nextBoard) {
      if (move && origins.length && (origins[0] || move.from == null)) {
        transfers.forEach(({to}, index) => glide(pieceAt(nextBoard, to, after.custom), origins[index], duration));
      }
      if (selectionChanged && !move && previousSelection != null) {
        squareAt(nextBoard, previousSelection, after.custom)?.animate(
          [{boxShadow: 'inset 0 0 0 3px #ffe79277'}, {boxShadow: 'inset 0 0 0 3px #ffe79200'}],
          {duration: 145, easing: 'ease-out'});
        const piece = lift && pieceAt(nextBoard, previousSelection, false);
        if (piece) glide(piece, lift, 165);
      }
      if (finished) nextBoard.animate([{outline: '2px solid #c4dc8970'}, {outline: '2px solid #c4dc8900'}], {duration: 320});
    }
    if (effect) laserEffect(effect, nextBoard, after.orientation === 'flipped');
    if (!sound) return;
    if (effect && (!move || effect.kind === 'fire')) playBoardCue(effect.kind === 'fire' ? 'laser' : 'transform');
    else if (finished) playBoardCue('finish');
    else if (move) playBoardCue(move.promotion ? 'promote' : move.check ? 'check' : move.castle ? 'castle' : move.drop ? 'drop' : move.capture ? 'capture' : 'move');
    else if (selectionChanged) playBoardCue(after.selection == null ? 'deselect' : 'select');
  };
}
