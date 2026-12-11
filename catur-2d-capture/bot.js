'use strict';

const ChessBot = (() => {
  const values = {p:100,n:320,b:330,r:500,q:900,k:0};
  const mate = 100000;

  function evaluate({board,turn}) {
    let total = 0;
    for (const [square,piece] of board.entries()) {
      if (!piece) continue;
      const [color,type] = piece;
      const rank = Math.floor(square / 8);
      const center = 7 - Math.abs(square % 8 - 3.5) - Math.abs(rank - 3.5);
      const advance = color === 'w' ? 6 - rank : rank - 1;
      const placement = type === 'k' ? -center * 3 : center * 5;
      const points = values[type] + placement + (type === 'p' ? advance * 8 : 0);
      total += color === turn ? points : -points;
    }
    return total;
  }

  function ordered(position,moves) {
    function priority(move) {
      const victim = move.enPassant ? 'p' : position.board[move.to]?.[1];
      const attacker = position.board[move.from][1];
      const capture = victim ? values[victim] * 10 - values[attacker] : 0;
      return capture + (move.promote ? values[move.promote] : 0) + (move.castle ? 50 : 0);
    }
    return [...moves].sort((a,b) => priority(b) - priority(a));
  }

  function search(position,depth,alpha,beta,ply) {
    const moves = Chess.legal(position);
    if (!moves.length) return Chess.inCheck(position) ? -mate + ply : 0;
    if (Chess.insufficient(position) || position.half >= 150) return 0;
    if (!depth) return evaluate(position);
    let best = -Infinity;
    for (const move of ordered(position,moves)) {
      const score = -search(Chess.play(position,move),depth - 1,-beta,-alpha,ply + 1);
      best = Math.max(best,score);
      alpha = Math.max(alpha,score);
      if (alpha >= beta) break;
    }
    return best;
  }

  function choose(position,moves,depth) {
    let bestMove = null;
    let bestScore = -Infinity;
    for (const move of ordered(position,moves)) {
      const score = -search(Chess.play(position,move),depth - 1,-Infinity,-bestScore,1);
      if (score > bestScore) {
        bestMove = move;
        bestScore = score;
      }
    }
    return bestMove;
  }

  return {choose};
})();
