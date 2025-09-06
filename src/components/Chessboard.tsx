import React, { useRef, useEffect, useState } from "react";
import "./pieceMoveAnimation.css";

export type Piece = "wK" | "wQ" | "wR" | "wB" | "wN" | "wP" | "bK" | "bQ" | "bR" | "bB" | "bN" | "bP" | null;

export type Board = Piece[][];

interface ChessboardProps {
  board: Board;
  selected: [number, number] | null;
  onSquareClick: (row: number, col: number) => void;
  lastMove?: { from: [number, number]; to: [number, number] };
  currentMove?: [number, number] | null;
  legalMoves?: [number, number][];
}

export const Chessboard: React.FC<ChessboardProps> = ({ board, selected, onSquareClick, lastMove, currentMove, legalMoves }) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const [animating, setAnimating] = useState(false);
  const [animPiece, setAnimPiece] = useState<string | null>(null);
  const [animFrom, setAnimFrom] = useState<[number, number] | null>(null);
  const [animTo, setAnimTo] = useState<[number, number] | null>(null);
  const [animStyle, setAnimStyle] = useState<React.CSSProperties | null>(null);
  // Animate when lastMove changes
  useEffect(() => {
    if (lastMove && board[lastMove.to[0]][lastMove.to[1]]) {
      const pieceVal = board[lastMove.to[0]][lastMove.to[1]];
      setAnimPiece(pieceVal!);
      setAnimFrom(lastMove.from);
      setAnimTo(lastMove.to);
      setAnimating(true);
      // Phase 1: render at from position
      const from = getSquarePos(lastMove.from[0], lastMove.from[1]);
      setAnimStyle({
        left: from.left + from.size / 2,
        top: from.top + from.size / 2,
        width: from.size,
        height: from.size,
        fontSize: 'min(7vw,7vh)',
        color: pieceVal && pieceVal[0] === 'w' ? '#eebbc3' : '#b8c1ec',
        transition: 'none',
        transform: 'translate(-50%,-50%)'
      });
      // Phase 2: after a tick, animate to destination
      setTimeout(() => {
        const to = getSquarePos(lastMove.to[0], lastMove.to[1]);
        setAnimStyle({
          left: from.left + from.size / 2,
          top: from.top + from.size / 2,
          width: from.size,
          height: from.size,
          fontSize: 'min(7vw,7vh)',
          color: pieceVal && pieceVal[0] === 'w' ? '#eebbc3' : '#b8c1ec',
          transition: 'transform 0.6s cubic-bezier(0.4,0,0.2,1)',
          transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) translate(-50%,-50%)`
        });
      }, 20);
      setTimeout(() => setAnimating(false), 620);
    }
  }, [lastMove, board]);

  // Helper to get square position in px
  function getSquarePos(row: number, col: number) {
    const boardEl = boardRef.current;
    if (!boardEl) return { left: 0, top: 0, size: 1 };
    const rect = boardEl.getBoundingClientRect();
    const size = rect.width / 8;
    return {
      left: col * size,
      top: row * size,
      size,
    };
  }

  return (
    <div
      ref={boardRef}
      className="grid grid-cols-8 aspect-square border-[3px] border-[#232946] shadow-2xl rounded-lg overflow-hidden bg-[#232946] relative"
      style={{
        width: 'min(95vw, calc(100vh - 220px))',
        height: 'min(95vw, calc(100vh - 220px))',
        maxWidth: 'min(95vw, calc(100vh - 220px))',
        maxHeight: 'min(95vw, calc(100vh - 220px))',
        boxShadow: '0 16px 40px 0 #000a, 0 2px 8px 0 #232946cc',
      }}
    >
      {/* Floating animated piece */}
      {animating && animPiece && animFrom && animTo && animStyle && (
        <span
          className="absolute z-50 pointer-events-none animate-piece-slide"
          style={animStyle}
        >
          {pieceToUnicode(animPiece as Piece)}
        </span>
      )}
      {board.map((row, r) =>
        row.map((piece, c) => {
          const isSelected = selected && selected[0] === r && selected[1] === c;
          const isLight = (r + c) % 2 === 1;
          const isLastMove = lastMove && ((lastMove.from[0] === r && lastMove.from[1] === c) || (lastMove.to[0] === r && lastMove.to[1] === c));
          const isCurrentMove = currentMove && currentMove[0] === r && currentMove[1] === c;
          const isLegalMove = legalMoves && legalMoves.some(([mr, mc]) => mr === r && mc === c);
          const pieceColor = piece && piece[0] === 'w' ? '#eebbc3' : '#b8c1ec';
          let squareBg = isLight ? 'bg-[#393e46]' : 'bg-[#232946]';
          let highlight = null;
          // Animate the piece if it just moved to this square
          if (lastMove && lastMove.to[0] === r && lastMove.to[1] === c) {
            //animate = 'animate-piece-move';
          }
          if (isLastMove) {
            highlight = <div className="absolute inset-0 rounded-md border-4 border-[#2563eb] pointer-events-none" style={{ boxShadow: '0 0 8px 2px #2563eb99' }}></div>;
            squareBg = 'bg-[#2563eb22]';
          }
          if (isCurrentMove) {
            highlight = <div className="absolute inset-0 rounded-md border-4 border-[#facc15] pointer-events-none" style={{ boxShadow: '0 0 8px 2px #facc1599' }}></div>;
            squareBg = 'bg-[#facc1522]';
          }
          // Hide piece if animating from or to this square
          const hidePiece = animating && animFrom && animTo && ((animFrom[0] === r && animFrom[1] === c) || (animTo[0] === r && animTo[1] === c));
          return (
            <button
              key={`${r}-${c}`}
              className={`relative flex items-center justify-center w-full h-full min-h-0 min-w-0 aspect-square text-[min(7vw,7vh)] sm:text-[min(7vw,7vh)] font-bold focus:outline-none ${squareBg} ${isSelected ? "z-10" : ""}`}
              style={{
                gridRow: r + 1,
                gridColumn: c + 1,
                color: pieceColor,
                boxShadow: isLight
                  ? 'inset 0 4px 12px #b8c1ec22, 0 2px 8px #393e4688'
                  : 'inset 0 8px 24px #232946cc, 0 2px 8px #0008',
                background: isLight
                  ? 'linear-gradient(160deg, #393e46 60%, #232946 100%)'
                  : 'linear-gradient(160deg, #232946 60%, #121629 100%)',
              }}
              onClick={() => onSquareClick(r, c)}
              tabIndex={0}
            >
              {highlight}
              {!hidePiece && (piece ? pieceToUnicode(piece) : "")}
              {isLegalMove && (
                <span className="absolute w-5 h-5 rounded-full bg-green-400/80 opacity-90 pointer-events-none" style={{ left: '50%', top: '50%', transform: 'translate(-50%,-50%)', boxShadow: '0 0 8px 2px #22c55e99' }}></span>
              )}
            </button>
          );
        })
      )}
    </div>
  );
};

function pieceToUnicode(piece: Piece): string {
  // Use black piece Unicode for all pieces
  const map: Record<Exclude<Piece, null>, string> = {
    wK: "♚", wQ: "♛", wR: "♜", wB: "♝", wN: "♞", wP: "♟",
    bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟",
  };
  return piece ? map[piece] : "";
}
