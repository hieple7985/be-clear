import React, { useState, useRef, useEffect, useCallback } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { BeClearClient } from "../solana/beClearClient";

const WHEEL_SEGMENTS = [
  { label: "0X", value: 0, color: "#6B7280" },
  { label: "0.5X", value: 0.5, color: "#EF4444" },
  { label: "1X", value: 1, color: "#3B82F6" },
  { label: "1.5X", value: 1.5, color: "#10B981" },
  { label: "2X", value: 2, color: "#F59E0B" },
  { label: "3X", value: 3, color: "#8B5CF6" },
  { label: "5X", value: 5, color: "#EC4899" },
  { label: "10X", value: 10, color: "#14B8A6" },
];

export const WheelGame: React.FC = () => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const anchorWallet = useAnchorWallet();
  const publicKey = anchorWallet?.publicKey || wallet.publicKey;
  const [betAmount, setBetAmount] = useState<string>("0.1");
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [result, setResult] = useState<number | null>(null);
  const [winnings, setWinnings] = useState<number>(0);
  const [placeTx, setPlaceTx] = useState<string | null>(null);
  const [resolveTx, setResolveTx] = useState<string | null>(null);
  const wheelRef = useRef<HTMLDivElement | null>(null);

  const spinWheel = useCallback(async () => {
    if (!anchorWallet || !publicKey) {
      alert("Vui lòng kết nối ví trước!");
      return;
    }

    if (isSpinning) return;

    const bet = parseFloat(betAmount);
    if (isNaN(bet) || bet <= 0) {
      alert("Vui lòng nhập số tiền cược hợp lệ!");
      return;
    }

    setIsSpinning(true);
    setResult(null);
    setWinnings(0);
    setPlaceTx(null);
    setResolveTx(null);

    try {
      const client = new BeClearClient(connection, anchorWallet);
      const lamports = Math.round(bet * LAMPORTS_PER_SOL);

      const placeRes = await client.placeBetLuckyWheel(lamports);
      setPlaceTx(placeRes.txSig);

      const resolveRes = await client.resolveGame(placeRes.gamePubkey);
      setResolveTx(resolveRes.txSig);

      const resultBytes: number[] = (resolveRes.game.result as number[]) ?? [];
      const info = client.decodeLuckyWheel(resultBytes, lamports);

      const segmentIndex = info.index % WHEEL_SEGMENTS.length;
      const segment = WHEEL_SEGMENTS[segmentIndex];

      const payoutSol = info.payoutLamports / LAMPORTS_PER_SOL;
      setResult(segment.value);
      setWinnings(payoutSol);

      if (wheelRef.current) {
        const angle = 360 / WHEEL_SEGMENTS.length;
        const targetRotation = 360 - (segmentIndex * angle + angle / 2);
        const fullRotations = 4;

        wheelRef.current.style.transition = "none";
        wheelRef.current.style.transform = "rotate(0deg)";

        requestAnimationFrame(() => {
          if (!wheelRef.current) return;
          wheelRef.current.style.transition = "transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)";
          wheelRef.current.style.transform = `rotate(${360 * fullRotations + targetRotation}deg)`;
        });
      }
    } catch (error: any) {
      console.error("Error spinning wheel:", error);
      alert("Có lỗi xảy ra khi quay: " + (error?.message || String(error)));
    } finally {
      setIsSpinning(false);
    }
  }, [anchorWallet, publicKey, betAmount, connection, isSpinning]);

  const resetGame = () => {
    setResult(null);
    setWinnings(0);
     setPlaceTx(null);
     setResolveTx(null);
    if (wheelRef.current) {
      wheelRef.current.style.transition = "none";
      wheelRef.current.style.transform = "rotate(0deg)";
    }
  };

  return (
    <div className="max-w-md mx-auto p-4">
      <h2 className="text-xl font-bold mb-6">🎡 Vòng quay may mắn</h2>

      <div className="relative w-64 h-64 mx-auto mb-8">
        <div
          ref={wheelRef}
          className="w-full h-full rounded-full border-4 border-slate-800 relative overflow-hidden"
          style={{ transform: "rotate(0deg)", transition: "transform 0s", transformOrigin: "center" }}
        >
          {WHEEL_SEGMENTS.map((segment, index) => {
            const angle = 360 / WHEEL_SEGMENTS.length;
            const rotate = angle * index;
            const skew = 90 - angle;

            return (
              <div
                key={index}
                className="absolute w-1/2 h-1/2 origin-bottom-right"
                style={{
                  transform: `rotate(${rotate}deg) skew(${skew}deg)` ,
                  backgroundColor: segment.color,
                  left: "50%",
                  top: "50%",
                  transformOrigin: "0% 0%",
                }}
              >
                <span
                  className="absolute text-white font-bold text-xs"
                  style={{
                    transform: `skew(${angle}deg) rotate(${angle / 2}deg)` ,
                    left: "20%",
                    top: "20%",
                    textShadow: "1px 1px 2px rgba(0,0,0,0.5)",
                  }}
                >
                  {segment.label}
                </span>
              </div>
            );
          })}

          <div className="absolute w-10 h-10 bg-white rounded-full top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center">
            <div className="w-3 h-3 bg-red-500 rounded-full" />
          </div>
        </div>

        <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-8 border-r-8 border-b-12 border-l-transparent border-r-transparent border-b-red-500" />
      </div>

      {result !== null ? (
        <div className="text-center">
          <div className={`text-2xl font-bold mb-4 ${result > 0 ? "text-green-400" : "text-red-400"}`}>
            {result > 0 ? `Bạn đã thắng ${winnings.toFixed(2)} SOL!` : "Chúc may mắn lần sau!"}
          </div>
          {(placeTx || resolveTx) && (
            <div className="mb-4 space-y-1 text-xs text-slate-400">
              {placeTx && (
                <a
                  href={`https://solscan.io/tx/${placeTx}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                  className="block underline underline-offset-2"
                >
                  Xem giao dịch đặt cược
                </a>
              )}
              {resolveTx && (
                <a
                  href={`https://solscan.io/tx/${resolveTx}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                  className="block underline underline-offset-2"
                >
                  Xem giao dịch kết quả
                </a>
              )}
            </div>
          )}
          <button
            onClick={resetGame}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-full text-sm font-medium transition-colors"
          >
            Chơi lại
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Số tiền cược (SOL)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              disabled={isSpinning}
            />
          </div>

          <button
            onClick={spinWheel}
            disabled={isSpinning}
            className={`w-full py-3 rounded-full font-bold text-white ${
              isSpinning
                ? "bg-slate-700 cursor-not-allowed"
                : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90"
            }`}
          >
            {isSpinning ? "Đang quay..." : "QUAY NGAY"}
          </button>

          <div className="text-center text-sm text-slate-400 mt-4">
            <p>Nhà cái có lợi thế: ~5%</p>
            <p className="mt-1">Tỷ lệ thắng: 50%</p>
          </div>
        </div>
      )}
    </div>
  );
};
