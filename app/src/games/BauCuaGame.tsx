import React, { useState } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { BeClearClient } from "../solana/beClearClient";

// Types
type SymbolType = 'nai' | 'bau' | 'ga' | 'ca' | 'cua' | 'tom';

interface SymbolData {
  emoji: string;
  name: string;
  multiplier: number;
}

const SYMBOLS: Record<SymbolType, SymbolData> = {
  'bau': { emoji: '🏮', name: 'Bầu', multiplier: 1 },
  'nai': { emoji: '🦌', name: 'Nai', multiplier: 4 },
  'tom': { emoji: '🦐', name: 'Tôm', multiplier: 1 },
  'ca': { emoji: '🐟', name: 'Cá', multiplier: 2 },
  'ga': { emoji: '🐔', name: 'Gà', multiplier: 3 },
  'cua': { emoji: '🦀', name: 'Cua', multiplier: 1 },
};

const SYMBOL_ORDER: SymbolType[] = ['nai', 'bau', 'ga', 'ca', 'cua', 'tom'];

export const BauCuaGame: React.FC = () => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const anchorWallet = useAnchorWallet();
  const publicKey = anchorWallet?.publicKey || wallet.publicKey;
  const [betAmount, setBetAmount] = useState<string>('0.1');
  const [selectedSymbol, setSelectedSymbol] = useState<SymbolType | null>(null);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [dice, setDice] = useState<SymbolType[]>(['bau', 'bau', 'bau']);
  const [placeTx, setPlaceTx] = useState<string | null>(null);
  const [resolveTx, setResolveTx] = useState<string | null>(null);
  const [result, setResult] = useState<{
    dice: SymbolType[];
    winningsSol: number;
    won: boolean;
  } | null>(null);

  const handleBet = (symbol: SymbolType) => {
    if (isRolling) return;

    setSelectedSymbol(prev => (prev === symbol ? null : symbol));
  };

  const rollDice = async () => {
    if (!anchorWallet || !publicKey) {
      alert('Vui lòng kết nối ví trước!');
      return;
    }

    if (!selectedSymbol) {
      alert('Vui lòng chọn 1 ô để đặt cược!');
      return;
    }

    const amountNumber = parseFloat(betAmount);
    if (!betAmount || Number.isNaN(amountNumber) || amountNumber <= 0) {
      alert('Vui lòng nhập số tiền cược hợp lệ!');
      return;
    }

    setIsRolling(true);
    setResult(null);
    setPlaceTx(null);
    setResolveTx(null);

    try {
      const client = new BeClearClient(connection, anchorWallet);
      const lamports = Math.round(amountNumber * LAMPORTS_PER_SOL);

      const choiceIndex = SYMBOL_ORDER.indexOf(selectedSymbol);
      if (choiceIndex < 0) {
        throw new Error('Ký hiệu không hợp lệ');
      }

      const placeRes = await client.placeBetBauCua(lamports, choiceIndex);
      setPlaceTx(placeRes.txSig);

      const resolveRes = await client.resolveGame(placeRes.gamePubkey);
      setResolveTx(resolveRes.txSig);

      const resultBytes: number[] = (resolveRes.game.result as number[]) ?? [];
      const indices = client.decodeBauCua(resultBytes);
      const finalDice: SymbolType[] = indices.map(i => SYMBOL_ORDER[i % SYMBOL_ORDER.length]);
      setDice(finalDice);

      const matches = indices.filter(i => (i % SYMBOL_ORDER.length) === choiceIndex).length;
      const winningsLamports = lamports * matches;
      const winningsSol = winningsLamports / LAMPORTS_PER_SOL;
      const won = winningsLamports > 0;

      setResult({
        dice: finalDice,
        winningsSol,
        won,
      });
    } catch (error: any) {
      console.error('Error rolling dice:', error);
      alert('Có lỗi xảy ra khi xúc xắc: ' + (error?.message || String(error)));
    } finally {
      setIsRolling(false);
    }
  };

  const resetGame = () => {
    setSelectedSymbol(null);
    setPlaceTx(null);
    setResolveTx(null);
    setResult(null);
  };

  const renderDice = () => {
    return (
      <div className="flex justify-center gap-4 my-6">
        {dice.map((symbol, index) => (
          <div 
            key={index} 
            className={`w-16 h-16 rounded-lg flex items-center justify-center text-4xl ${
              isRolling ? 'animate-pulse' : ''
            }`}
          >
            {SYMBOLS[symbol].emoji}
          </div>
        ))}
      </div>
    );
  };

  const renderResult = () => {
    if (!result) return null;
    
    return (
      <div className="mt-6 text-center">
        <div className="text-lg font-semibold mb-4">
          {result.won ? (
            <span className="text-green-400">🎉 Bạn đã thắng {result.winningsSol.toFixed(3)} SOL!</span>
          ) : (
            <span className="text-red-400">😢 Chúc may mắn lần sau!</span>
          )}
        </div>
        <div className="text-sm text-slate-400 mb-6">
          Kết quả: {result.dice.map(s => SYMBOLS[s].name).join(', ')}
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
    );
  };

  return (
    <div className="max-w-md mx-auto p-4">
      <h2 className="text-xl font-bold mb-6">🦀 Bầu Cua</h2>
      
      {isRolling ? (
        <div className="text-center py-8">
          <div className="animate-pulse text-lg mb-4">Đang xúc xắc...</div>
          {renderDice()}
        </div>
      ) : result ? (
        <>
          {renderDice()}
          {renderResult()}
        </>
      ) : (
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
              className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-6"
              placeholder="Nhập số SOL"
              disabled={isRolling}
            />
            
            <div className="grid grid-cols-3 gap-3">
              {Object.entries(SYMBOLS).map(([key, data]) => {
                const symbol = key as SymbolType;
                const isSelected = selectedSymbol === symbol;
                
                return (
                  <button
                    key={key}
                    onClick={() => handleBet(symbol)}
                    className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all ${
                      isSelected 
                        ? 'border-indigo-500 bg-indigo-500/10' 
                        : 'border-slate-700 hover:border-indigo-500/50'
                    }`}
                  >
                    <span className="text-3xl mb-1">{data.emoji}</span>
                    <span className="text-sm font-medium">{data.name}</span>
                    <span className="text-xs text-slate-400 mt-1">
                      {isSelected ? `${betAmount || '0'} SOL` : `x${data.multiplier}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          
          <div className="fixed bottom-20 left-0 right-0 bg-slate-950/90 backdrop-blur-sm p-4 border-t border-slate-800">
            <div className="max-w-md mx-auto flex justify-between items-center">
              <div className="text-sm">
                <div className="text-slate-400">Cược</div>
                <div className="font-bold">
                  {selectedSymbol
                    ? `${betAmount || '0'} SOL vào ${SYMBOLS[selectedSymbol].name}`
                    : 'Chưa chọn'}
                </div>
              </div>
              
              <button
                onClick={rollDice}
                disabled={isRolling || !selectedSymbol}
                className={`px-6 py-3 rounded-full font-bold text-white ${
                  !isRolling && selectedSymbol
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:opacity-90' 
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {isRolling ? 'Đang xúc xắc...' : 'XÚC XẮC'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
