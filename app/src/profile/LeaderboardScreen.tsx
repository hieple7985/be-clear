import React, { useEffect, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { BeClearClient } from "../solana/beClearClient";

interface LeaderboardRow {
  rank: number;
  user: PublicKey;
  totalGames: number;
  totalWins: number;
  totalWageredSol: number;
  totalPayoutsSol: number;
}

export const LeaderboardScreen: React.FC = () => {
  const { connection } = useConnection();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      setError(null);

      try {
        const dummyWallet: any = {
          publicKey: null,
          signTransaction: async () => { throw new Error("not implemented"); },
          signAllTransactions: async () => { throw new Error("not implemented"); },
        };
        const client = new BeClearClient(connection, dummyWallet);
        const all = await client.program.account.userStats.all();

        const mapped: LeaderboardRow[] = all
          .map((item: any) => {
            const acc = item.account;
            const totalGames = Number(acc.totalGames?.toString?.() || "0");
            const totalWins = Number(acc.totalWins?.toString?.() || "0");
            const totalWageredLamports = Number(acc.totalWagered?.toString?.() || "0");
            const totalPayoutsLamports = Number(acc.totalPayouts?.toString?.() || "0");

            return {
              rank: 0,
              user: item.publicKey as PublicKey,
              totalGames,
              totalWins,
              totalWageredSol: totalWageredLamports / LAMPORTS_PER_SOL,
              totalPayoutsSol: totalPayoutsLamports / LAMPORTS_PER_SOL,
            };
          })
          .filter((r) => r.totalGames > 0)
          .sort((a, b) => b.totalWageredSol - a.totalWageredSol)
          .slice(0, 20)
          .map((r, idx) => ({ ...r, rank: idx + 1 }));

        setRows(mapped);
      } catch (e: any) {
        setError(e?.message || String(e));
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [connection]);

  if (loading) {
    return (
      <div className="max-w-md mx-auto p-4 text-center text-sm text-slate-400">
        Đang tải bảng xếp hạng...
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto p-4 text-center text-sm text-red-400">
        Lỗi khi tải leaderboard: {error}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="max-w-md mx-auto p-4 text-center text-sm text-slate-400">
        Chưa có dữ liệu leaderboard. Hãy chơi thử vài ván để tạo dữ liệu.
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto p-4">
      <h2 className="text-lg font-semibold mb-4">Leaderboard</h2>
      <div className="space-y-2">
        {rows.map((row) => {
          const address = row.user.toBase58();
          const short = `${address.slice(0, 4)}...${address.slice(-4)}`;
          const roi =
            row.totalWageredSol > 0
              ? ((row.totalPayoutsSol - row.totalWageredSol) / row.totalWageredSol) * 100
              : 0;

          return (
            <div
              key={address}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <div className="w-6 text-center text-[11px] text-slate-400">#{row.rank}</div>
                <div>
                  <div className="font-medium text-slate-100">{short}</div>
                  <div className="text-[10px] text-slate-500">
                    {row.totalGames} games · {row.totalWins} wins
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-300">
                  {row.totalWageredSol.toFixed(3)} SOL wagered
                </div>
                <div className="text-[10px] text-slate-500">
                  ROI {roi >= 0 ? "+" : ""}
                  {roi.toFixed(1)}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
