
import { Board } from "../components/Chessboard";


// --- Stockfish Web Worker Integration ---
// Helper to create a Stockfish worker from local public directory (CORS-safe)
function createStockfishWorker(): Worker {
  return new Worker("/stockfish.js");
}

// Helper: Convert board to FEN (simple, assumes standard chess)
function boardToFEN(board: Board, turn: "w" | "b" = "w"): string {
  let fen = "";
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) {
        empty++;
      } else {
        if (empty > 0) {
          fen += empty;
          empty = 0;
        }
        // FEN uses uppercase for white, lowercase for black
        const p = piece[1];
        fen += piece[0] === "w" ? p.toUpperCase() : p.toLowerCase();
      }
    }
    if (empty > 0) fen += empty;
    if (r < 7) fen += "/";
  }
  fen += ` ${turn} - - 0 1`;
  return fen;
}

// Async: Get best move from Stockfish via web worker
export async function getStockfishAIMove(board: Board, turn: "w" | "b" = "b", depth: number = 12): Promise<{ from: [number, number], to: [number, number] } | null> {
  return new Promise((resolve) => {
    const worker = createStockfishWorker();
    const fen = boardToFEN(board, turn);
    let bestMove: string | null = null;
    worker.onmessage = (event: MessageEvent) => {
      const line = typeof event.data === "string" ? event.data : "";
      if (line.startsWith("bestmove")) {
        bestMove = line.split(" ")[1];
        if (bestMove && bestMove.length === 4) {
          const from: [number, number] = [8 - parseInt(bestMove[1]), bestMove.charCodeAt(0) - 97];
          const to: [number, number] = [8 - parseInt(bestMove[3]), bestMove.charCodeAt(2) - 97];
          resolve({ from, to });
        } else {
          resolve(null);
        }
        worker.terminate();
      }
    };
    worker.postMessage("uci");
    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(`go depth ${depth}`); // Use selected depth
  });
}


