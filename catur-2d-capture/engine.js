'use strict';

const Chess = (() => {
  const orthogonal = [[1,0],[-1,0],[0,1],[0,-1]];
  const diagonal = [[1,1],[1,-1],[-1,1],[-1,-1]];
  const adjacent = [...orthogonal, ...diagonal];
  const knights = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
  const promotions = ['q', 'r', 'b', 'n'];
  const other = color => color === 'w' ? 'b' : 'w';
  const file = square => square % 8;
  const rank = square => square >> 3;
  const forward = color => color === 'w' ? -1 : 1;
  const home = color => color === 'w' ? 56 : 0;
  const name = square => 'abcdefgh'[file(square)] + (8 - rank(square));

  function offset(square, dx, dy) {
    const x = file(square) + dx;
    const y = rank(square) + dy;
    return x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1;
  }

  function start() {
    const board = Array(64).fill(null);
    for (const color of ['w', 'b']) {
      [...'rnbqkbnr'].forEach((type, index) => {
        board[home(color) + index] = color + type;
        board[home(color) + forward(color) * 8 + index] = color + 'p';
      });
    }
    return {board, turn:'w', rights:'KQkq', ep:-1, half:0};
  }

  function attacked(board, square, color) {
    for (const dx of [-1, 1]) {
      if (board[offset(square, dx, -forward(color))] === color + 'p') return true;
    }
    if (knights.some(([dx,dy]) => board[offset(square,dx,dy)] === color + 'n')) return true;
    for (const [dx, dy] of adjacent) {
      let distance = 1;
      for (let target = offset(square,dx,dy); target !== -1; target = offset(target,dx,dy)) {
        const piece = board[target];
        if (piece) {
          const slider = dx && dy ? 'b' : 'r';
          if (piece[0] === color && (piece[1] === slider || piece[1] === 'q' ||
              (piece[1] === 'k' && distance === 1))) return true;
          break;
        }
        distance++;
      }
    }
    return false;
  }

  function inCheck(position, color = position.turn) {
    return attacked(position.board, position.board.indexOf(color + 'k'), other(color));
  }

  function candidates(position, from) {
    const { board, turn, rights, ep } = position;
    const piece = board[from];
    if (piece?.[0] !== turn) return [];
    const moves = [];
    function add(to, special = {}) {
      if (to === -1 || board[to]?.[0] === turn || board[to]?.[1] === 'k') return;
      if (piece[1] === 'p' && (rank(to) === 0 || rank(to) === 7)) {
        for (const promote of promotions) moves.push({from, to, promote});
        return;
      }
      moves.push({from, to, ...special});
    }

    const type = piece[1];
    if (type === 'p') {
      const dy = forward(turn);
      const one = offset(from,0,dy);
      if (one !== -1 && !board[one]) {
        add(one);
        const two = offset(from,0,dy * 2);
        if (rank(from) === (turn === 'w' ? 6 : 1) && !board[two]) add(two);
      }
      for (const dx of [-1,1]) {
        const to = offset(from,dx,dy);
        if (board[to]?.[0] === other(turn)) add(to);
        else if (to !== -1 && to === ep) add(to, {enPassant:true});
      }
      return moves;
    }

    const vectors = {n:knights,k:adjacent,q:adjacent,b:diagonal,r:orthogonal}[type];
    for (const [dx,dy] of vectors) {
      for (let to = offset(from,dx,dy); to !== -1; to = offset(to,dx,dy)) {
        add(to);
        if (board[to] || type === 'k' || type === 'n') break;
      }
    }
    if (type === 'k' && from === home(turn) + 4 && !inCheck(position)) {
      for (const [side, step, rookFile, emptyFiles] of [
        ['K',1,7,[5,6]], ['Q',-1,0,[1,2,3]],
      ]) {
        const right = turn === 'w' ? side : side.toLowerCase();
        if (!rights.includes(right) || board[home(turn) + rookFile] !== turn + 'r' ||
            emptyFiles.some(x => board[home(turn) + x])) continue;
        const crossing = board.slice();
        crossing[from] = null;
        crossing[from + step] = piece;
        if (!attacked(crossing, from + step, other(turn))) add(from + 2 * step, {castle:side});
      }
    }
    return moves;
  }

  function play(position, move) {
    const {from,to,promote,enPassant,castle} = move;
    const board = position.board.slice();
    const piece = board[from];
    const [color,type] = piece;
    const captured = enPassant || Boolean(board[to]);
    board[from] = null;
    board[to] = promote ? color + promote : piece;
    if (enPassant) board[to - forward(color) * 8] = null;
    if (castle) {
      const rookFrom = home(color) + (castle === 'K' ? 7 : 0);
      board[castle === 'K' ? to - 1 : to + 1] = board[rookFrom];
      board[rookFrom] = null;
    }

    let rights = position.rights;
    if (type === 'k') rights = rights.replace(color === 'w' ? /[KQ]/g : /[kq]/g, '');
    for (const [square,right] of [[63,'K'],[56,'Q'],[7,'k'],[0,'q']]) {
      if (from === square || to === square) rights = rights.replace(right, '');
    }
    return {
      board, rights, turn:other(color),
      ep: type === 'p' && Math.abs(to - from) === 16 ? (from + to) / 2 : -1,
      half: type === 'p' || captured ? 0 : position.half + 1,
    };
  }

  function legal(position, from = null) {
    const squares = from === null ? position.board.map((_,index) => index) : [from];
    return squares.flatMap(square => candidates(position,square))
      .filter(move => !inCheck(play(position,move),position.turn));
  }

  function key(position, moves = legal(position)) {
    const ep = moves.some(move => move.enPassant) ? position.ep : -1;
    return [position.board.map(piece => piece || '--').join(''), position.turn, position.rights, ep].join('|');
  }

  function insufficient({board}) {
    const pieces = board.flatMap((piece,index) => piece && piece[1] !== 'k' ? [{piece,index}] : []);
    if (pieces.length === 0) return true;
    if (pieces.length === 1) return /[bn]/.test(pieces[0].piece[1]);
    const colorOf = index => (file(index) + rank(index)) % 2;
    return pieces.every(({piece,index}) => piece[1] === 'b' && colorOf(index) === colorOf(pieces[0].index));
  }

  return {start,legal,play,inCheck,key,insufficient,name,other,promotions};
})();
