
import { Piece, Board } from "../components/Chessboard";

export function isWhite(piece: Piece | null) {
  return piece && piece[0] === "w";
}

export function isBlack(piece: Piece | null) {
  return piece && piece[0] === "b";
}

// Helper: check if a square is on the board
function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

// Helper: has a piece moved from its original square?
function hasMoved(square: [number, number], turn: "w" | "b", history: { from: [number, number], to: [number, number], piece: string }[]) {
  for (const h of history) {
    if ((h.from[0] === square[0] && h.from[1] === square[1]) || (h.to[0] === square[0] && h.to[1] === square[1])) {
      if (h.piece[0] === turn) return true;
    }
  }
  return false;
}

// Enhanced makeMove: supports promotion, en passant, castling
export function makeMove(
  board: Board,
  from: [number, number],
  to: [number, number],
  opts?: { promotion?: boolean; enPassant?: boolean; castling?: boolean; history?: { from: [number, number], to: [number, number], piece: string }[] }
): Board {
  const newBoard = board.map((row) => [...row]);
  const piece = newBoard[from[0]][from[1]];
  // Pawn promotion
  if (piece && piece[1] === "P" && (to[0] === 0 || to[0] === 7)) {
    newBoard[to[0]][to[1]] = (piece[0] + "Q") as Piece;
    newBoard[from[0]][from[1]] = null;
    return newBoard;
  }
  // En passant
  if (
    opts?.enPassant &&
    piece && piece[1] === "P" &&
    Math.abs(from[1] - to[1]) === 1 &&
    board[to[0]][to[1]] === null &&
    ((piece[0] === "w" && from[0] === 3 && to[0] === 2) || (piece[0] === "b" && from[0] === 4 && to[0] === 5))
  ) {
    newBoard[to[0]][to[1]] = piece;
    newBoard[from[0]][from[1]] = null;
    newBoard[from[0]][to[1]] = null; // capture pawn
    return newBoard;
  }
  // Castling
  if (
    opts?.castling &&
    piece && piece[1] === "K" &&
    from[1] === 4 && (to[1] === 6 || to[1] === 2)
  ) {
    // Kingside
    if (to[1] === 6) {
      newBoard[from[0]][6] = piece;
      newBoard[from[0]][4] = null;
      newBoard[from[0]][5] = newBoard[from[0]][7];
      newBoard[from[0]][7] = null;
      return newBoard;
    }
    // Queenside
    if (to[1] === 2) {
      newBoard[from[0]][2] = piece;
      newBoard[from[0]][4] = null;
      newBoard[from[0]][3] = newBoard[from[0]][0];
      newBoard[from[0]][0] = null;
      return newBoard;
    }
  }
  // Normal move
  newBoard[to[0]][to[1]] = piece;
  newBoard[from[0]][from[1]] = null;
  return newBoard;
}

// Full chess move logic for all pieces and captures
// Added: pawn promotion, castling, en passant
export function getLegalMoves(
  board: Board,
  from: [number, number],
  turn: "w" | "b",
  history?: { from: [number, number], to: [number, number], piece: string }[]
): [number, number][] {
  const [r, c] = from;
  const piece = board[r][c];
  if (!piece || piece[0] !== turn) return [];
  const moves: [number, number][] = [];
  const enemy = turn === "w" ? "b" : "w";
  // Generate pseudo-legal moves (ignoring check)
  if (piece[1] === "P") {
    const dir = turn === "w" ? -1 : 1;
    // Normal move
    if (inBounds(r + dir, c) && !board[r + dir][c]) moves.push([r + dir, c]);
    // Double move
    if ((turn === "w" && r === 6) || (turn === "b" && r === 1)) {
      if (!board[r + dir][c] && inBounds(r + 2 * dir, c) && !board[r + 2 * dir][c]) {
        moves.push([r + 2 * dir, c]);
      }
    }
    // Captures
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc) && board[r + dir][c + dc] && board[r + dir][c + dc]?.[0] === enemy) {
        moves.push([r + dir, c + dc]);
      }
    }
    // En passant
    if (history && history.length > 0) {
      const last = history[history.length - 1];
      if (last && last.piece[1] === "P" && Math.abs(last.from[0] - last.to[0]) === 2 && last.to[0] === r && Math.abs(last.to[1] - c) === 1) {
        if (turn === "w" && r === 3) moves.push([r - 1, last.to[1]]);
        if (turn === "b" && r === 4) moves.push([r + 1, last.to[1]]);
      }
    }
  } else if (piece[1] === "N") {
    for (const [dr, dc] of [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ]) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && (!board[nr][nc] || (board[nr][nc]?.[0] === enemy))) {
        moves.push([nr, nc]);
      }
    }
  } else if (piece[1] === "K") {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc]?.[0] === enemy)) {
          moves.push([nr, nc]);
        }
      }
    }
    // Castling
    if (!isKingInCheck(board, turn)) {
      // King/rook must not have moved
      const homeRow = turn === "w" ? 7 : 0;
      if (r === homeRow && c === 4) {
        // Kingside
        if (
          board[homeRow][5] === null &&
          board[homeRow][6] === null &&
          board[homeRow][7] === turn + "R" &&
          !isKingInCheck(makeMove(board, [homeRow, 4], [homeRow, 5]), turn) &&
          !isKingInCheck(makeMove(board, [homeRow, 4], [homeRow, 6]), turn)
        ) {
          // Check move history for unmoved king/rook
          if (!hasMoved([homeRow, 4], turn, history ?? [])) {
            if (!hasMoved([homeRow, 7], turn, history ?? [])) {
              moves.push([homeRow, 6]);
            }
          }
        }
        // Queenside
        if (
          board[homeRow][3] === null &&
          board[homeRow][2] === null &&
          board[homeRow][1] === null &&
          board[homeRow][0] === turn + "R" &&
          !isKingInCheck(makeMove(board, [homeRow, 4], [homeRow, 3]), turn) &&
          !isKingInCheck(makeMove(board, [homeRow, 4], [homeRow, 2]), turn)
        ) {
          if (!hasMoved([homeRow, 4], turn, history ?? [])) {
            if (!hasMoved([homeRow, 0], turn, history ?? [])) {
              moves.push([homeRow, 2]);
            }
          }
        }
      }
    }
  } else if (piece[1] === "B") {
    for (const [dr, dc] of [
      [-1, -1], [-1, 1], [1, -1], [1, 1],
    ]) {
      for (let i = 1; i < 8; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        if (!board[nr][nc]) moves.push([nr, nc]);
        else {
          if (board[nr][nc]?.[0] === enemy) moves.push([nr, nc]);
          break;
        }
      }
    }
  } else if (piece[1] === "R") {
    for (const [dr, dc] of [
      [-1, 0], [1, 0], [0, -1], [0, 1],
    ]) {
      for (let i = 1; i < 8; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        if (!board[nr][nc]) moves.push([nr, nc]);
        else {
          if (board[nr][nc]?.[0] === enemy) moves.push([nr, nc]);
          break;
        }
      }
    }
  } else if (piece[1] === "Q") {
    for (const [dr, dc] of [
      [-1, -1], [-1, 1], [1, -1], [1, 1],
      [-1, 0], [1, 0], [0, -1], [0, 1],
    ]) {
      for (let i = 1; i < 8; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        if (!board[nr][nc]) moves.push([nr, nc]);
        else {
          if (board[nr][nc]?.[0] === enemy) moves.push([nr, nc]);
          break;
        }
      }
    }
  }
  // Filter out moves that leave own king in check
  return moves.filter(([toR, toC]) => {
    const newBoard = makeMove(board, [r, c], [toR, toC], { promotion: false, enPassant: true, castling: true, history });
    return !isKingInCheck(newBoard, turn);
  });
}
// Helper: check if the given color's king is in check
export function isKingInCheck(board: Board, turn: "w" | "b") {
  let kingPos: [number, number] | null = null;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === (turn === "w" ? "wK" : "bK")) {
        kingPos = [r, c];
      }
    }
  }
  if (!kingPos) return false;
  const enemy = turn === "w" ? "b" : "w";
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c]?.[0] === enemy) {
        const moves = getPseudoLegalMoves(board, [r, c], enemy);
        if (moves.some(([mr, mc]) => mr === kingPos![0] && mc === kingPos![1])) {
          return true;
        }
      }
    }
  }
  return false;
}
// Helper: get pseudo-legal moves for check detection (ignores king safety)
export function getPseudoLegalMoves(
  board: Board,
  from: [number, number],
  turn: "w" | "b"
): [number, number][] {
  const [r, c] = from;
  const piece = board[r][c];
  if (!piece || piece[0] !== turn) return [];
  const moves: [number, number][] = [];
  const enemy = turn === "w" ? "b" : "w";
  if (piece[1] === "P") {
    const dir = turn === "w" ? -1 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) moves.push([r + dir, c]);
    if ((turn === "w" && r === 6) || (turn === "b" && r === 1)) {
      if (!board[r + dir][c] && inBounds(r + 2 * dir, c) && !board[r + 2 * dir][c]) {
        moves.push([r + 2 * dir, c]);
      }
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc) && board[r + dir][c + dc] && board[r + dir][c + dc]?.[0] === enemy) {
        moves.push([r + dir, c + dc]);
      }
    }
  } else if (piece[1] === "N") {
    for (const [dr, dc] of [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ]) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && (!board[nr][nc] || (board[nr][nc]?.[0] === enemy))) {
        moves.push([nr, nc]);
      }
    }
  } else if (piece[1] === "K") {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc]?.[0] === enemy)) {
          moves.push([nr, nc]);
        }
      }
    }
  } else if (piece[1] === "B") {
    for (const [dr, dc] of [
      [-1, -1], [-1, 1], [1, -1], [1, 1],
    ]) {
      for (let i = 1; i < 8; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        if (!board[nr][nc]) moves.push([nr, nc]);
        else {
          if (board[nr][nc]?.[0] === enemy) moves.push([nr, nc]);
          break;
        }
      }
    }
  } else if (piece[1] === "R") {
    for (const [dr, dc] of [
      [-1, 0], [1, 0], [0, -1], [0, 1],
    ]) {
      for (let i = 1; i < 8; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        if (!board[nr][nc]) moves.push([nr, nc]);
        else {
          if (board[nr][nc]?.[0] === enemy) moves.push([nr, nc]);
          break;
        }
      }
    }
  } else if (piece[1] === "Q") {
    for (const [dr, dc] of [
      [-1, -1], [-1, 1], [1, -1], [1, 1],
      [-1, 0], [1, 0], [0, -1], [0, 1],
    ]) {
      for (let i = 1; i < 8; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (!inBounds(nr, nc)) break;
        if (!board[nr][nc]) moves.push([nr, nc]);
        else {
          if (board[nr][nc]?.[0] === enemy) moves.push([nr, nc]);
          break;
        }
      }
    }
  }
  return moves;
}

// ...existing code...

// Enhanced makeMove: supports promotion, en passant, castling
// ...existing code...

// Helper: has a piece moved from its original square?
// ...existing code...

// Returns true if the given color is checkmated
export function isCheckmate(board: Board, turn: "w" | "b"): boolean {
  // Find king position
  let kingPos: [number, number] | null = null;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === (turn === "w" ? "wK" : "bK")) {
        kingPos = [r, c];
      }
    }
  }
  if (!kingPos) return false; // No king, not checkmate (should be game over by capture)
  // If king is not in check, not checkmate
  if (!isKingInCheck(board, turn)) return false;
  // If king has any legal moves, not checkmate
  if (getLegalMoves(board, kingPos, turn).length > 0) return false;
  // If any piece has a legal move that blocks/captures the threat, not checkmate
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c]?.[0] === turn) {
        const moves = getLegalMoves(board, [r, c], turn);
        if (moves.length > 0) {
          // If the king itself, already checked above
          if (r === kingPos[0] && c === kingPos[1]) continue;
          // If any other piece can move, not checkmate
          return false;
        }
      }
    }
  }
  return true;
}
