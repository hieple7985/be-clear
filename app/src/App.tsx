import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useState } from "react";
import { TaiXiuGame } from "./games/TaiXiuGame";
import { BauCuaGame } from "./games/BauCuaGame";
import { WheelGame } from "./games/WheelGame";
import { ProfileScreen } from "./profile/ProfileScreen";
import { LeaderboardScreen } from "./profile/LeaderboardScreen";

type GameType = 'tai-xiu' | 'bau-cua' | 'wheel' | null;
type TabType = 'games' | 'profile' | 'leaderboard';

function App() {
  const [currentGame, setCurrentGame] = useState<GameType>(null);
  const [activeTab, setActiveTab] = useState<TabType>('games');
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-50">
      <header className="px-4 py-3 border-b border-slate-800 flex items-center justify-between max-w-md w-full mx-auto">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-semibold">
            BC
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold tracking-tight">BE-CLEAR</span>
            <span className="text-[10px] text-slate-400">On-chain Casino · Devnet</span>
          </div>
        </div>
        <div className="scale-90 origin-right">
          <WalletMultiButton className="!h-8 !rounded-full !bg-slate-800 !text-[11px] !px-3 !py-1" />
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-4 p-4 max-w-md w-full mx-auto pb-20">
        {activeTab === 'games' && !currentGame && (
          <>
            <section>
              <h1 className="text-lg font-semibold mb-1">MVP Games</h1>
              <p className="text-xs text-slate-400">
                3 mini games chạy trên Solana Devnet. Kết nối ví để đặt cược và trải
                nghiệm demo.
              </p>
            </section>

            <section className="grid grid-cols-1 gap-3">
              <button 
                onClick={() => setCurrentGame('tai-xiu')}
                className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-left active:scale-[0.99] transition-transform hover:border-indigo-500/50"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">🎲 Tài Xỉu</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      3 dice · Over / Under · House edge ~2.78%
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-1 rounded-full bg-slate-800 text-slate-300">
                    PvE
                  </span>
                </div>
              </button>

              <button 
                onClick={() => setCurrentGame('bau-cua')}
                className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-left active:scale-[0.99] transition-transform hover:border-indigo-500/50"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">🦀 Bầu Cua</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      3 dice · 6 symbols · Multi-bet
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-1 rounded-full bg-slate-800 text-slate-300">
                    PvE
                  </span>
                </div>
              </button>

              <button 
                onClick={() => setCurrentGame('wheel')}
                className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-left active:scale-[0.99] transition-transform hover:border-indigo-500/50"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">🎡 Vòng quay</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Weighted wheel · Max 10x
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-1 rounded-full bg-slate-800 text-slate-300">
                    PvE
                  </span>
                </div>
              </button>
            </section>
          </>
        )}

        {activeTab === 'games' && currentGame && (
          <div className="relative">
            <button 
              onClick={() => setCurrentGame(null)}
              className="absolute -top-1 -left-1 p-2 text-slate-400 hover:text-white"
            >
              ← Quay lại
            </button>
            
            {currentGame === 'tai-xiu' && <TaiXiuGame />}
            {currentGame === 'bau-cua' && <BauCuaGame />}
            {currentGame === 'wheel' && <WheelGame />}
          </div>
        )}

        {activeTab === 'profile' && (
          <ProfileScreen />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardScreen />
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 border-t border-slate-800 bg-slate-950/95 backdrop-blur-sm">
        <div className="max-w-md mx-auto flex items-center justify-around py-2 text-[11px] text-slate-400">
          <button 
            className={`flex flex-col items-center gap-0.5 ${activeTab === 'games' ? 'text-indigo-400' : 'hover:text-slate-200'}`}
            onClick={() => setActiveTab('games')}
          >
            <span>Games</span>
          </button>
          <button
            className={`flex flex-col items-center gap-0.5 ${activeTab === 'profile' ? 'text-indigo-400' : 'hover:text-slate-200'}`}
            onClick={() => {
              setCurrentGame(null);
              setActiveTab('profile');
            }}
          >
            <span>Profile</span>
          </button>
          <button
            className={`flex flex-col items-center gap-0.5 ${activeTab === 'leaderboard' ? 'text-indigo-400' : 'hover:text-slate-200'}`}
            onClick={() => {
              setCurrentGame(null);
              setActiveTab('leaderboard');
            }}
          >
            <span>Leaderboard</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default App;
