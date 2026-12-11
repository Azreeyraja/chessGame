'use strict';

const board = document.querySelector('#board');
const statusLabel = document.querySelector('#status');
const historyList = document.querySelector('#history');
const emptyLabel = document.querySelector('#empty');
const undo = document.querySelector('#undo');
const mode = document.querySelector('#mode');
const difficulty = document.querySelector('#difficulty');
const difficultySetting = document.querySelector('#difficulty-setting');
const drawButton = document.querySelector('#draw');
const promotion = document.querySelector('#promotion');
const choices = document.querySelector('#choices');
const glyphs = {k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const titles = {k:'Raja',q:'Queen',r:'Rook',b:'Bishop',n:'Knight',p:'Pawn'};
const colors = {w:'Putih',b:'Hitam'};
let positions, log, position, moves, selected, result, drawClaim;
let flipped = false;
let gameMode = mode.value;
let botTimer;

function botsTurn() {
  return gameMode === 'bot' && position.turn === 'b' && !result;
}

function scheduleBot() {
  clearTimeout(botTimer);
  if (!botsTurn()) return;
  botTimer = setTimeout(() => {
    if (!botsTurn()) return;
    const move = ChessBot.choose(position,moves,Number(difficulty.value));
    if (move) commit(move);
  }, 340);
}
const squares = [];

for (let index = 0; index < 64; index++) {
  const square = document.createElement('button');
  square.type = 'button';
  square.addEventListener('click', () => select(flipped ? 63 - index : index));
  square.addEventListener('keydown', event => navigate(event,index));
  squares.push(square);
  board.append(square);
}

function navigate(event, index) {
  const dx = {ArrowLeft:-1,ArrowRight:1}[event.key] || 0;
  const dy = {ArrowUp:-1,ArrowDown:1}[event.key] || 0;
  if (!dx && !dy) return;
  event.preventDefault();
  const x = index % 8 + dx;
  const y = Math.floor(index / 8) + dy;
  if (x >= 0 && x < 8 && y >= 0 && y < 8) squares[y * 8 + x].focus();
}

function reset() {
  positions = [Chess.start()];
  log = [];
  update();
}

function update(animatedMove) {
  position = positions.at(-1);
  moves = Chess.legal(position);
  selected = null;
  result = '';
  drawClaim = '';
  const check = Chess.inCheck(position);
  const key = Chess.key(position,moves);
  const repetitions = positions.filter(previous => Chess.key(previous) === key).length;
  if (!moves.length) result = check
    ? `Checkmate · ${colors[Chess.other(position.turn)]} menang`
    : 'Seri · Stalemate';
  else if (Chess.insufficient(position)) result = 'Seri · Buah tidak mencukupi';
  else if (repetitions >= 5) result = 'Seri · Kedudukan berulang lima kali';
  else if (position.half >= 150) result = 'Seri · Peraturan 75 gerakan';
  else if (repetitions >= 3) drawClaim = 'Seri · Kedudukan berulang tiga kali';
  else if (position.half >= 100) drawClaim = 'Seri · Peraturan 50 gerakan';
  render();
  if (animatedMove) animateMove(animatedMove, positions.at(-2));
  renderHistory();
  scheduleBot();
}

function pieceIcon(piece) {
  const icon = document.createElement('span');
  icon.className = `piece ${piece[0] === 'w' ? 'white' : 'black'}`;
  icon.setAttribute('aria-hidden','true');
  icon.textContent = glyphs[piece[1]];
  return icon;
}

function coordinate(text, edge) {
  const label = document.createElement('span');
  label.className = 'coord ' + edge;
  label.setAttribute('aria-hidden','true');
  label.textContent = text;
  return label;
}

function render() {
  const check = Chess.inCheck(position);
  const last = log.at(-1)?.move;
  const destinations = new Set(moves.filter(move => move.from === selected).map(move => move.to));
  board.setAttribute('aria-busy',String(botsTurn()));
  difficultySetting.hidden = gameMode !== 'bot';
  statusLabel.textContent = result || (botsTurn()
    ? `Bot sedang berfikir…${check ? ' · Check' : ''}`
    : `Giliran ${colors[position.turn]}${check ? ' · Check' : ''}`);
  undo.disabled = !log.length;
  undo.textContent = gameMode === 'bot' ? 'Undur giliran' : 'Undur gerakan';
  drawButton.hidden = Boolean(result) || botsTurn() || !drawClaim;
  squares.forEach((square,index) => {
    const id = flipped ? 63 - index : index;
    const piece = position.board[id];
    const target = destinations.has(id);
    const label = Chess.name(id);
    square.className = 'square ' + ((Math.floor(id / 8) + id % 8) % 2 ? 'dark' : 'light');
    square.classList.toggle('last',last?.from === id || last?.to === id);
    square.classList.toggle('selected',selected === id);
    square.classList.toggle('target',target);
    square.classList.toggle('capture',target && Boolean(piece));
    square.classList.toggle('check',check && piece === position.turn + 'k');
    square.setAttribute('aria-pressed',String(selected === id));
    square.setAttribute('aria-label',label + (piece ? ` · ${titles[piece[1]]} ${colors[piece[0]]}` : '') +
      (target ? ' · Gerakan sah' : ''));
    square.replaceChildren();
    if (piece) square.append(pieceIcon(piece));
    if (index % 8 === 0) square.append(coordinate(label[1],'rank'));
    if (index >= 56) square.append(coordinate(label[0],'file'));
  });
}

function renderHistory() {
  emptyLabel.hidden = Boolean(log.length);
  historyList.replaceChildren();
  for (let index = 0; index < log.length; index += 2) {
    const row = document.createElement('li');
    for (const entry of log.slice(index,index + 2)) {
      const label = document.createElement('span');
      label.textContent = entry.label;
      row.append(label);
    }
    historyList.append(row);
  }
  historyList.scrollTop = historyList.scrollHeight;
}

function select(id) {
  if (result || botsTurn()) return;
  const options = moves.filter(move => move.from === selected && move.to === id);
  if (options.length > 1) {
    choices.replaceChildren(...options.map(move => {
      const button = document.createElement('button');
      button.setAttribute('aria-label', titles[move.promote]);
      button.append(pieceIcon(position.turn + move.promote));
      button.addEventListener('click', () => {
        promotion.close();
        commit(move);
      });
      return button;
    }));
    promotion.showModal();
    return;
  }
  if (options.length) {
    commit(options[0]);
    return;
  }
  selected = selected !== id && position.board[id]?.[0] === position.turn ? id : null;
  render();
}

function commit(move) {
  const capture = move.enPassant || position.board[move.to];
  const next = Chess.play(position,move);
  let label = move.castle
    ? (move.castle === 'K' ? 'O-O' : 'O-O-O')
    : Chess.name(move.from) + (capture ? '×' : '–') + Chess.name(move.to);
  if (move.promote) label += '=' + move.promote.toUpperCase();
  if (Chess.inCheck(next)) label += Chess.legal(next).length ? '+' : '#';
  log.push({move,label});
  positions.push(next);
  update(move);
}

function animateMove(move, previous) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const displayedSquare = id => squares[flipped ? 63 - id : id];
  const slideDuration = 220;

  function slide(from,to) {
    const source = displayedSquare(from);
    const destination = displayedSquare(to);
    const icon = destination.querySelector('.piece');
    if (!icon?.animate) return;
    const start = source.getBoundingClientRect();
    const end = destination.getBoundingClientRect();
    icon.animate([
      {transform:`translate(${start.left - end.left}px, ${start.top - end.top}px)`},
      {transform:'translate(0, 0)'},
    ],{duration:slideDuration,easing:'cubic-bezier(.2,.75,.2,1)'});
    destination.classList.add('moving');
  }

  slide(move.from,move.to);

  const capturedAt = move.enPassant ? Math.floor(move.from / 8) * 8 + move.to % 8 : move.to;
  const captured = previous.board[capturedAt];
  if (captured) {
    const square = displayedSquare(capturedAt);
    const ghost = pieceIcon(captured);
    ghost.classList.add('captured-piece');
    const flash = document.createElement('span');
    flash.className = 'capture-flash';
    flash.setAttribute('aria-hidden','true');
    square.append(ghost,flash);
    ghost.animate([
      {opacity:1, transform:'translateY(0) scale(1)'},
      {opacity:0, transform:'translateY(-25%) scale(.65)'},
    ],{delay:slideDuration,duration:230,easing:'ease-out',fill:'forwards'})
      .addEventListener('finish', () => ghost.remove());
    flash.animate([
      {opacity:0, transform:'scale(.45)'},
      {opacity:1, transform:'scale(.8)', offset:.24},
      {opacity:0, transform:'scale(1.25)'},
    ],{delay:slideDuration,duration:330,easing:'ease-out'})
      .addEventListener('finish', () => flash.remove());
  }

  if (move.castle) {
    const kingside = move.castle === 'K';
    slide(move.to + (kingside ? 1 : -2),move.to + (kingside ? -1 : 1));
  }
}

mode.addEventListener('change', () => {
  if (log.length && !window.confirm('Tukar mod dan mula permainan baru?')) {
    mode.value = gameMode;
    return;
  }
  gameMode = mode.value;
  reset();
});

document.querySelector('#reset').addEventListener('click',reset);
document.querySelector('#flip').addEventListener('click', () => {
  flipped = !flipped;
  render();
});
function undoMove() {
  if (!log.length || promotion.open) return;
  const count = gameMode === 'bot' && position.turn === 'w' ? 2 : 1;
  log.splice(-count);
  positions.splice(-count);
  update();
}

undo.addEventListener('click',undoMove);
document.addEventListener('keydown', event => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey ||
      event.key.toLowerCase() !== 'z' || undo.disabled || promotion.open) return;
  event.preventDefault();
  if (!event.repeat) undoMove();
});
drawButton.addEventListener('click', () => {
  result = drawClaim;
  selected = null;
  render();
});
reset();
