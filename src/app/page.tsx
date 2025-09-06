"use client";
import React, { useState, useEffect } from "react";
import { Chessboard, Board } from "../components/Chessboard";
import { getLegalMoves, makeMove, isCheckmate, isKingInCheck } from "../engine/chess";
import { getStockfishAIMove } from "../engine/ai";

export default function Home() {
  const [board, setBoard] = useState<Board>([
    ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
    ["bP", "bP", "bP", "bP", "bP", "bP", "bP", "bP"],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ["wP", "wP", "wP", "wP", "wP", "wP", "wP", "wP"],
    ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"],
  ]);
  const [turn, setTurn] = useState<"w" | "b">("w");
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [legalMoves, setLegalMoves] = useState<[number, number][]>([]);
  const [status, setStatus] = useState<string>("White to move");
  const [history, setHistory] = useState<{ board: Board; move: string; turn: string }[]>([]);
  const [ai, setAI] = useState<"none" | "random" | "minimax" | "stockfish">("stockfish");
  const [stockfishDepth, setStockfishDepth] = useState<number>(12);
  const [timerOption, setTimerOption] = useState<number>(300); // seconds
  const [userTimeLeft, setUserTimeLeft] = useState<number>(300);
  const [aiTimeLeft, setAiTimeLeft] = useState<number>(300);
  const [timerActive, setTimerActive] = useState<boolean>(false);
  // Track if the first move has been made
  const [firstMoveMade, setFirstMoveMade] = useState(false);
  const [increment, setIncrement] = useState<number>(0);
  const [lastMove, setLastMove] = useState<{ from: [number, number]; to: [number, number] } | null>(null);
  const [currentMove, setCurrentMove] = useState<[number, number] | null>(null);


  // AI move effect
  useEffect(() => {
    if (ai === "stockfish" && turn === "b" && !status.startsWith("Game over") && !status.startsWith("Draw")) {
      setTimeout(async () => {
        const aiMove = await getStockfishAIMove(board, "b", stockfishDepth);
        if (aiMove) {
          handleMove(aiMove.from, aiMove.to);
        } else {
          setStatus("Game over: White wins!");
        }
      }, 500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, ai, board, status, stockfishDepth]);

  // Prompt to adjust Stockfish strength after game ends
  useEffect(() => {
    if (ai === "stockfish" && (status.startsWith("Game over") || status.startsWith("Draw"))) {
      if (status.includes("White wins")) {
        setTimeout(() => {
          if (window.confirm("You won! Would you like to increase the Stockfish level for a greater challenge?")) {
            setStockfishDepth(d => Math.min(d + 2, 20));
          }
        }, 500);
      } else if (status.includes("Black wins")) {
        setTimeout(() => {
          if (window.confirm("Stockfish won! Would you like to decrease the Stockfish level for an easier game?")) {
            setStockfishDepth(d => Math.max(d - 2, 4));
          }
        }, 500);
      }
    }
  }, [status, ai]);

  // Start timers on new game
  const isNewGame = board.length === 0;
  useEffect(() => {
    setUserTimeLeft(timerOption);
    setAiTimeLeft(timerOption);
    setTimerActive(false); // Don't start timer yet
    setFirstMoveMade(false);
  }, [timerOption, isNewGame]);

  // Timer countdown effect (runs only for the side whose turn it is)
  useEffect(() => {
    if (!timerActive || status.startsWith("Game over") || status.startsWith("Draw")) return;
    let interval: NodeJS.Timeout;
    if ((turn === "w")) {
      // User's turn
      if (userTimeLeft > 0) {
        interval = setInterval(() => {
          setUserTimeLeft(t => t - 1);
        }, 1000);
      }
    } else {
      // AI's turn
      if (ai !== "none" && aiTimeLeft > 0) {
        interval = setInterval(() => {
          setAiTimeLeft(t => t - 1);
        }, 1000);
      }
    }
    return () => clearInterval(interval);
  }, [timerActive, turn, userTimeLeft, aiTimeLeft, status, ai]);

  // Start timer after first move
  useEffect(() => {
    if (firstMoveMade) setTimerActive(true);
  }, [firstMoveMade]);

  // End game if either timer runs out
  useEffect(() => {
    if (userTimeLeft <= 0 && timerActive && !status.startsWith("Game over") && !status.startsWith("Draw")) {
      setStatus("Game over: You lost on time!");
      setTimerActive(false);
    } else if (aiTimeLeft <= 0 && timerActive && !status.startsWith("Game over") && !status.startsWith("Draw")) {
      setStatus("Game over: AI lost on time!");
      setTimerActive(false);
    }
  }, [userTimeLeft, aiTimeLeft, timerActive, status]);

  function handleMove(from: [number, number], to: [number, number]) {
    if (!firstMoveMade) setFirstMoveMade(true);
    setLastMove({ from, to });
    setCurrentMove(null);
    const piece = board[from[0]][from[1]];
    const dest = board[to[0]][to[1]];
    const moveStr = `${piece ? piece : ""}${String.fromCharCode(97 + from[1])}${8 - from[0]}-${String.fromCharCode(97 + to[1])}${8 - to[0]}${dest ? "x" + dest : ""}`;
    // Enable castling if king moves two squares
    let isCastling = false;
    if (piece && piece[1] === "K" && Math.abs(to[1] - from[1]) === 2) {
      isCastling = true;
    }
    const newBoard = makeMove(board, from, to, { castling: isCastling });
    setBoard(newBoard);
    setHistory((h) => [...h, { board: newBoard, move: moveStr, turn }]);

    // Draw detection: threefold repetition
    const hist = [...history, { board: newBoard, move: moveStr, turn }];
    // Draw detection: threefold repetition and 50-move rule removed (handled by Stockfish)
    setSelected(null);
    setLegalMoves([]);

    // Check for checkmate or king immobility after move
    const nextTurn = turn === "w" ? "b" : "w";
    let kingPos: [number, number] | null = null;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (newBoard[r][c] === (nextTurn === "w" ? "wK" : "bK")) {
          kingPos = [r, c];
        }
      }
    }
    const kingExists = !!kingPos;
    if (!kingExists) {
      setStatus(`${turn === "w" ? "White" : "Black"} wins by capture!`);
      return;
    }
    const kingMoves = kingPos ? getLegalMoves(newBoard, kingPos, nextTurn) : [];
    if (kingMoves.length === 0) {
      if (isCheckmate(newBoard, nextTurn)) {
        setStatus(`${turn === "w" ? "White" : "Black"} wins by checkmate!`);
        return;
      }
      // If king cannot move but is not in check, do not declare win, check for stalemate below
    }
    // Normal stalemate (no legal moves for any piece)
    const allMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (newBoard[r][c] && newBoard[r][c]?.[0] === nextTurn) {
          allMoves.push(...getLegalMoves(newBoard, [r, c], nextTurn));
        }
      }
    }
    if (allMoves.length === 0) {
      // Only stalemate if not in check
      if (!isCheckmate(newBoard, nextTurn) && !isKingInCheck(newBoard, nextTurn)) {
        setStatus("Draw by stalemate!");
        return;
      }
    }
    setTurn(nextTurn);
    setStatus(nextTurn === "w" ? "White to move" : "Black to move");

    // Add increment to the player who just moved (after turn switch)
    setTimeout(() => {
      if (turn === "w") {
        setUserTimeLeft(t => t + increment);
      } else {
        setAiTimeLeft(t => t + increment);
      }
    }, 0);
  }



  function handleSquareClick(r: number, c: number) {
    if (turn === "b" && ai !== "none") return;
    if (selected) {
      if (legalMoves.some(([mr, mc]) => mr === r && mc === c)) {
        handleMove(selected, [r, c]);
        return;
      } else {
        setSelected(null);
        setLegalMoves([]);
        setCurrentMove([r, c]);
        return;
      }
    }
    const piece = board[r][c];
    if (piece && piece[0] === turn) {
      setSelected([r, c]);
      setLegalMoves(getLegalMoves(board, [r, c], turn));
      setCurrentMove([r, c]);
    }
  }

  function handleUndo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setBoard(prev.board);
    setTurn(prev.turn as "w" | "b");
    setHistory((h) => h.slice(0, -1));
    setStatus(prev.turn === "w" ? "White to move" : "Black to move");
    setSelected(null);
    setLegalMoves([]);
  }

  function handleAIChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setAI(e.target.value as "none" | "random" | "minimax" | "stockfish");
  }

  function resetGame() {
    setBoard([
      ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
      ["bP", "bP", "bP", "bP", "bP", "bP", "bP", "bP"],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ["wP", "wP", "wP", "wP", "wP", "wP", "wP", "wP"],
      ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"],
    ]);
    setTurn("w");
    setSelected(null);
    setLegalMoves([]);
    setStatus("White to move");
    setHistory([]);
    setUserTimeLeft(timerOption);
    setAiTimeLeft(timerOption);
    setFirstMoveMade(false);
    setTimerActive(false);
  }

  // When selecting timer or resetting game, do not start timer immediately
  // Instead, reset firstMoveMade and set timerActive to false
  const handleTimerOptionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setTimerOption(Number(e.target.value));
    setUserTimeLeft(Number(e.target.value));
    setAiTimeLeft(Number(e.target.value));
    setFirstMoveMade(false);
    setTimerActive(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#232946] via-[#5f6caf] to-[#7f53ac] py-2">
      <div className="flex flex-col sm:flex-row items-center justify-center w-full max-w-full">
        {/* Board on the left */}
        <div className="flex-shrink-0 flex items-center justify-center p-8 md:p-12">
          <Chessboard
            board={board}
            selected={selected}
            onSquareClick={handleSquareClick}
            lastMove={lastMove ?? undefined}
            currentMove={currentMove}
            legalMoves={legalMoves}
          />
        </div>
        {/* Right side: AI timer, info panel, user timer stacked vertically */}
        <div className="flex flex-col items-center w-full max-w-xl min-w-[400px]">
          {/* AI timer panel above info panel */}
          <div className="w-full flex justify-center mb-4">
            <div className="bg-[#393e46] text-[#b8c1ec] rounded-2xl px-10 py-8 text-8xl font-mono shadow-2xl w-full text-center border-2 border-[#b8c1ec] tracking-widest select-none">
              {Math.floor(aiTimeLeft / 60)}:{(aiTimeLeft % 60).toString().padStart(2, "0")}
            </div>
          </div>
          {/* Info panel */}
          <div className="flex flex-col justify-start items-start bg-[#232946]/80 border-2 border-[#393e46] rounded-xl px-12 py-4 w-full min-h-[600px] backdrop-blur-md shadow-2xl transition-all duration-500 hover:shadow-[0_8px_40px_0_#7f53ac55]">
            {/* Move History */}
            <div className="w-full mb-4">
              <div className="font-semibold text-lg text-[#eebbc3] mb-1">Move History</div>
              <div className="bg-[#232946] rounded-lg p-2 max-h-48 overflow-y-auto text-[#b8c1ec] text-base font-mono shadow-inner border border-[#393e46] transition-all duration-300 hover:shadow-lg">
                {history.length === 0 ? (
                  <div className="text-[#b8c1ec]/60 italic">No moves yet</div>
                ) : (
                  <ol className="list-decimal list-inside">
                    {history.map((h, i) => (
                      <li key={i} className="truncate transition-all duration-200 hover:bg-[#393e46] hover:text-[#eebbc3] rounded px-1 cursor-pointer text-lg">{h.move}</li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
            {/* Controls */}
            <div className="flex flex-col gap-3 w-full mb-4 text-base md:text-lg">
              <label className="font-semibold text-base md:text-lg text-[#eebbc3] w-full">AI:
                <select className="border-2 border-[#b8c1ec] rounded p-2 text-base md:text-lg font-bold bg-[#232946] focus:outline-none focus:ring-2 focus:ring-[#eebbc3] text-[#eebbc3] w-full mt-1 transition-all duration-200 hover:scale-105" value={ai} onChange={handleAIChange}>
                  <option value="none">None (2P)</option>
                  <option value="random">Random (Black)</option>
                  <option value="minimax">Minimax (Black)</option>
                  <option value="stockfish">Stockfish (Black)</option>
                </select>
              </label>
              {ai === "stockfish" && (
                <div className="flex flex-col items-start w-full">
                  <label className="font-semibold text-[#eebbc3] mb-1">Stockfish Level (Depth):</label>
                  <select
                    className="border-2 border-[#b8c1ec] rounded p-2 text-base font-bold bg-[#232946] focus:outline-none focus:ring-2 focus:ring-[#eebbc3] text-[#eebbc3] w-full transition-all duration-200 hover:scale-105"
                    value={stockfishDepth}
                    onChange={e => setStockfishDepth(Number(e.target.value))}
                  >
                    {[4, 6, 8, 10, 12, 14, 16, 18, 20].map(d => (
                      <option key={d} value={d}>{d} (Level {d})</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex flex-col items-start w-full">
                <label className="font-semibold text-[#eebbc3] mb-1">Timer:</label>
                <select
                  className="border-2 border-[#b8c1ec] rounded p-2 text-base font-bold bg-[#232946] focus:outline-none focus:ring-2 focus:ring-[#eebbc3] text-[#eebbc3] w-full mt-1 transition-all duration-200 hover:scale-105"
                  value={timerOption}
                  onChange={handleTimerOptionChange}
                >
                  <option value={180}>3 Minutes</option>
                  <option value={300}>5 Minutes</option>
                  <option value={600}>10 Minutes</option>
                </select>
                <label className="font-semibold text-[#eebbc3] mt-2">Increment (sec/move):</label>
                <select
                  className="border-2 border-[#b8c1ec] rounded p-2 text-base font-bold bg-[#232946] focus:outline-none focus:ring-2 focus:ring-[#eebbc3] text-[#eebbc3] w-full mt-1 transition-all duration-200 hover:scale-105"
                  value={increment}
                  onChange={e => setIncrement(Number(e.target.value))}
                >
                  <option value={0}>0</option>
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                </select>
              </div>
            </div>
            {/* Status and actions */}
            <div className="w-full flex flex-col items-center mt-2">
              <div className="text-base font-semibold mb-2 text-[#b8c1ec] drop-shadow text-center w-full transition-all duration-300 animate-pulse" style={{ animationDuration: '2s' }}>{status}</div>
              <div className="flex gap-4 w-full justify-center mt-4">
                <button className="bg-[#393e46] hover:bg-[#232946] text-[#eebbc3] font-bold py-3 px-8 rounded-xl shadow-lg border-2 border-[#b8c1ec] text-lg md:text-xl transition-all duration-200 transform hover:scale-110 active:scale-95 focus:outline-none focus:ring-4 focus:ring-[#eebbc3]/40 animate-bounce-once" onClick={handleUndo}>
                  Undo
                </button>
                <button className="bg-[#eebbc3] hover:bg-[#b8c1ec] text-[#232946] font-bold py-3 px-8 rounded-xl shadow-lg border-2 border-[#b8c1ec] text-lg md:text-xl transition-all duration-200 transform hover:scale-110 active:scale-95 focus:outline-none focus:ring-4 focus:ring-[#b8c1ec]/40 animate-bounce-once" onClick={resetGame}>
                  New Game
                </button>
              </div>
            </div>
          </div>
          {/* User timer panel below info panel */}
          <div className="w-full flex justify-center mt-4">
            <div className="bg-[#393e46] text-[#eebbc3] rounded-2xl px-10 py-8 text-8xl font-mono shadow-2xl w-full text-center border-2 border-[#eebbc3] tracking-widest select-none">
              {Math.floor(userTimeLeft / 60)}:{(userTimeLeft % 60).toString().padStart(2, "0")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Add this to your global CSS (e.g., in globals.css or a component CSS file) for a one-time bounce animation */
/*
@keyframes bounce-once {
  0% { transform: scale(1); }
  20% { transform: scale(1.15); }
  40% { transform: scale(0.95); }
  60% { transform: scale(1.05); }
  80% { transform: scale(0.98); }
  100% { transform: scale(1); }
}
.animate-bounce-once {
  animation: bounce-once 0.5s;
}
*/
