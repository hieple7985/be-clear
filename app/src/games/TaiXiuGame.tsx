import React, { useState } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { BeClearClient } from "../solana/beClearClient";

// Types
type BetType = 'tai' | 'xiu' | null;
type GameState = 'betting' | 'rolling' | 'result';

export const TaiXiuGame: React.FC = () => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const anchorWallet = useAnchorWallet();
  const publicKey = anchorWallet?.publicKey || wallet.publicKey;
  const [betAmount, setBetAmount] = useState<string>('0.1');
  const [selectedBet, setSelectedBet] = useState<BetType>(null);
  const [gameState, setGameState] = useState<GameState>('betting');
  const [diceValues, setDiceValues] = useState<[number, number, number]>([1, 1, 1]);
  const [placeTx, setPlaceTx] = useState<string | null>(null);
  const [resolveTx, setResolveTx] = useState<string | null>(null);
  const [isWon, setIsWon] = useState<boolean>(false);
  const [gamePubkey, setGamePubkey] = useState<PublicKey | null>(null);

  const handleBet = async (betType: BetType) => {
    if (!anchorWallet || !publicKey) {
      alert('Vui lòng kết nối ví trước!');
      return;
    }

    const amountNumber = parseFloat(betAmount);
    if (!betAmount || Number.isNaN(amountNumber) || amountNumber <= 0) {
      alert('Vui lòng nhập số tiền cược hợp lệ!');
      return;
    }

    setSelectedBet(betType);
    setGameState('rolling');
    setPlaceTx(null);
    setResolveTx(null);

    try {
      const client = new BeClearClient(connection, anchorWallet);
      const lamports = Math.round(amountNumber * LAMPORTS_PER_SOL);

      const placeRes = await client.placeBetTaiXiu(lamports, betType === 'tai' ? 'tai' : 'xiu');
      setPlaceTx(placeRes.txSig);
      setGamePubkey(placeRes.gamePubkey);

      const resolveRes = await client.resolveGame(placeRes.gamePubkey);
      setResolveTx(resolveRes.txSig);

      const resultBytes: number[] = (resolveRes.game.result as number[]) ?? [];
      const newDice = client.decodeTaiXiuDice(resultBytes);
      setDiceValues(newDice);

      const sum = newDice.reduce((a, b) => a + b, 0);
      const isTai = sum >= 11;
      const didWin = (betType === 'tai' && isTai) || (betType === 'xiu' && !isTai);

      setIsWon(didWin);
      setGameState('result');
    } catch (error: any) {
      console.error('Error placing bet:', error);
      alert('Có lỗi xảy ra khi đặt cược: ' + (error?.message || String(error)));
      setGameState('betting');
    }
  };

  const resetGame = () => {
    setGameState('betting');
    setSelectedBet(null);
    setBetAmount('0.1');
    setPlaceTx(null);
    setResolveTx(null);
    setGamePubkey(null);
  };

  const renderDice = () => {
    return (
      <div className="flex justify-center gap-4 my-6">
        {diceValues.map((value, index) => (
          <div key={index} className="w-12 h-12 bg-white rounded-md flex items-center justify-center text-2xl font-bold text-slate-900">
            {value}
          </div>
        ))}
      </div>
    );
  };

  const renderResult = () => {
    const sum = diceValues.reduce((a, b) => a + b, 0);
    const isTai = sum >= 11;
    
    return (
      <div className="mt-6 text-center">
        <div className="text-lg font-semibold mb-2">
          Kết quả: {sum} điểm ({isTai ? 'TÀI' : 'XỈU'})
        </div>
        <div className={`text-xl font-bold ${isWon ? 'text-green-400' : 'text-red-400'}`}>
          {isWon ? '🎉 Bạn đã thắng!' : '😢 Bạn đã thua'}
        </div>
        {(placeTx || resolveTx) && (
          <div className="mt-4 space-y-1 text-xs text-slate-400">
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
          className="mt-6 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-full text-sm font-medium transition-colors"
        >
          Chơi lại
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-md mx-auto p-4">
      <h2 className="text-xl font-bold mb-4">🎲 Tài Xỉu</h2>
      
      {gameState === 'rolling' && (
        <div className="text-center py-8">
          <div className="animate-pulse text-lg mb-4">Đang xúc xắc...</div>
          {renderDice()}
        </div>
      )}
      
      {gameState === 'result' ? (
        <>
          {renderDice()}
          {renderResult()}
        </>
      ) : gameState === 'betting' && (
        <>
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Số tiền cược (SOL)
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Nhập số SOL"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => handleBet('tai')}
              className={`py-4 rounded-xl font-bold text-lg ${
                selectedBet === 'tai'
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-slate-800 hover:bg-slate-700'
              } transition-colors`}
            >
              TÀI (11-17)
              <div className="text-xs font-normal mt-1">1:1</div>
            </button>
            
            <button
              onClick={() => handleBet('xiu')}
              className={`py-4 rounded-xl font-bold text-lg ${
                selectedBet === 'xiu'
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-slate-800 hover:bg-slate-700'
              } transition-colors`}
            >
              XỈU (4-10)
              <div className="text-xs font-normal mt-1">1:1</div>
            </button>
          </div>
          
          <div className="mt-6 text-center text-sm text-slate-400">
            <p>Nhà cái có lợi thế: 2.78%</p>
            <p className="mt-1">Số dư khả dụng: - SOL</p>
          </div>
        </>
      )}
    </div>
  );
};
