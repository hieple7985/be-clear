import React, { useEffect, useState } from "react";
import { useConnection, useAnchorWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { BeClearClient } from "../solana/beClearClient";

interface UserStatsView {
  totalGames: number;
  totalWageredSol: number;
  totalPayoutsSol: number;
  totalWins: number;
}

export const ProfileScreen: React.FC = () => {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<UserStatsView | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      if (!wallet || !wallet.publicKey) {
        setStats(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const client = new BeClearClient(connection, wallet);
        const raw = await client.program.account.userStats.fetchNullable(
          client.getUserStatsPda(wallet.publicKey),
        );

        if (!raw) {
          setStats(null);
        } else {
          const totalGames = Number(raw.totalGames?.toString?.() || "0");
          const totalWins = Number(raw.totalWins?.toString?.() || "0");
          const totalWageredLamports = Number(raw.totalWagered?.toString?.() || "0");
          const totalPayoutsLamports = Number(raw.totalPayouts?.toString?.() || "0");

          setStats({
            totalGames,
            totalWins,
            totalWageredSol: totalWageredLamports / LAMPORTS_PER_SOL,
            totalPayoutsSol: totalPayoutsLamports / LAMPORTS_PER_SOL,
          });
        }
      } catch (e: any) {
        setError(e?.message || String(e));
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [connection, wallet]);

  if (!wallet || !wallet.publicKey) {
    return (
      <div className="max-w-md mx-auto p-4 text-center text-sm text-slate-400">
        Kết nối ví để xem thống kê cá nhân.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-md mx-auto p-4 text-center text-sm text-slate-400">
        Đang tải thống kê...
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto p-4 text-center text-sm text-red-400">
        Lỗi khi tải thống kê: {error}
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-md mx-auto p-4 text-center text-sm text-slate-400">
        Chưa có dữ liệu. Hãy chơi thử một vài ván để tạo thống kê.
      </div>
    );
  }

  const roi =
    stats.totalWageredSol > 0
      ? ((stats.totalPayoutsSol - stats.totalWageredSol) / stats.totalWageredSol) * 100
      : 0;

  const winRate =
    stats.totalGames > 0 ? (stats.totalWins / stats.totalGames) * 100 : 0;

  return (
    <div className="max-w-md mx-auto p-4 space-y-4">
      <section>
        <h2 className="text-lg font-semibold mb-1">Hồ sơ của bạn</h2>
        <p className="text-xs text-slate-400 break-all">
          Ví: {wallet.publicKey.toBase58()}
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <div className="text-[11px] text-slate-400 mb-1">Tổng số ván</div>
          <div className="text-lg font-semibold">{stats.totalGames}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <div className="text-[11px] text-slate-400 mb-1">Số ván thắng</div>
          <div className="text-lg font-semibold">{stats.totalWins}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <div className="text-[11px] text-slate-400 mb-1">Tổng cược</div>
          <div className="text-lg font-semibold">
            {stats.totalWageredSol.toFixed(3)} <span className="text-xs">SOL</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <div className="text-[11px] text-slate-400 mb-1">Tổng trả thưởng</div>
          <div className="text-lg font-semibold">
            {stats.totalPayoutsSol.toFixed(3)} <span className="text-xs">SOL</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-indigo-500/40 bg-slate-900 px-4 py-3">
          <div className="text-[11px] text-slate-400 mb-1">ROI</div>
          <div className="text-lg font-semibold">
            {roi >= 0 ? "+" : ""}
            {roi.toFixed(2)}%
          </div>
        </div>
        <div className="rounded-xl border border-emerald-500/40 bg-slate-900 px-4 py-3">
          <div className="text-[11px] text-slate-400 mb-1">Win rate</div>
          <div className="text-lg font-semibold">{winRate.toFixed(2)}%</div>
        </div>
      </section>
    </div>
  );
};
