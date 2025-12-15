import { AnchorProvider, BN, Idl, Program } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey, SystemProgram } from "@solana/web3.js";

const PROGRAM_ID = new PublicKey("pyjbjauZr7faCpeKwBo58rjDLLE15AtxJ7MHQ4xFEVc");

const IDL: Idl = {
  version: "0.1.0",
  name: "be_clear",
  instructions: [
    {
      name: "initialize",
      accounts: [
        { name: "authority", isMut: true, isSigner: true },
        { name: "treasury", isMut: true, isSigner: false },
        { name: "systemProgram", isMut: false, isSigner: false },
      ],
      args: [],
    },
    {
      name: "placeBet",
      accounts: [
        { name: "player", isMut: true, isSigner: true },
        { name: "treasury", isMut: true, isSigner: false },
        { name: "game", isMut: true, isSigner: false },
        { name: "userStats", isMut: true, isSigner: false },
        { name: "systemProgram", isMut: false, isSigner: false },
      ],
      args: [
        { name: "gameType", type: "u8" },
        { name: "choice", type: "u8" },
        { name: "amount", type: "u64" },
      ],
    },
    {
      name: "resolveGame",
      accounts: [
        { name: "player", isMut: true, isSigner: true },
        { name: "treasury", isMut: true, isSigner: false },
        { name: "game", isMut: true, isSigner: false },
        { name: "userStats", isMut: true, isSigner: false },
        { name: "systemProgram", isMut: false, isSigner: false },
      ],
      args: [],
    },
  ],
  accounts: [
    {
      name: "treasury",
      type: {
        kind: "struct",
        fields: [
          { name: "authority", type: "publicKey" },
          { name: "totalWagered", type: "u64" },
          { name: "totalPayouts", type: "u64" },
          { name: "totalGames", type: "u64" },
          { name: "bump", type: "u8" },
        ],
      },
    },
    {
      name: "game",
      type: {
        kind: "struct",
        fields: [
          { name: "player", type: "publicKey" },
          { name: "gameType", type: "u8" },
          { name: "choice", type: "u8" },
          { name: "amount", type: "u64" },
          { name: "status", type: "u8" },
          { name: "result", type: { array: ["u8", 32] } },
          { name: "createdAt", type: "i64" },
          { name: "resolvedAt", type: "i64" },
        ],
      },
    },
    {
      name: "userStats",
      type: {
        kind: "struct",
        fields: [
          { name: "user", type: "publicKey" },
          { name: "totalGames", type: "u64" },
          { name: "totalWagered", type: "u64" },
          { name: "totalPayouts", type: "u64" },
          { name: "totalWins", type: "u64" },
        ],
      },
    },
  ],
};

export class BeClearClient {
  connection: Connection;
  wallet: any;
  provider: AnchorProvider;
  program: Program;

  constructor(connection: Connection, wallet: any) {
    this.connection = connection;
    this.wallet = wallet;
    this.provider = new AnchorProvider(connection, wallet, {
      preflightCommitment: "processed",
    } as any);
    this.program = new Program(IDL, PROGRAM_ID, this.provider);
  }

  getTreasuryPda(): PublicKey {
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from("treasury")],
      PROGRAM_ID,
    );
    return pda;
  }

  getUserStatsPda(user: PublicKey): PublicKey {
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from("user_stats"), user.toBuffer()],
      PROGRAM_ID,
    );
    return pda;
  }

  async placeBetTaiXiu(amountLamports: number, bet: "tai" | "xiu") {
    if (!this.wallet.publicKey) throw new Error("Wallet not connected");

    const gameKeypair = Keypair.generate();
    const treasury = this.getTreasuryPda();
    const userStats = this.getUserStatsPda(this.wallet.publicKey as PublicKey);

    const gameType = 0;
    const choice = bet === "tai" ? 0 : 1;
    const amount = new BN(amountLamports);

    const txSig = await this.program.methods
      .placeBet(gameType, choice, amount)
      .accounts({
        player: this.wallet.publicKey,
        treasury,
        game: gameKeypair.publicKey,
        userStats,
        systemProgram: SystemProgram.programId,
      })
      .signers([gameKeypair])
      .rpc();

    return { txSig, gamePubkey: gameKeypair.publicKey };
  }

  async placeBetBauCua(amountLamports: number, choiceIndex: number) {
    if (!this.wallet.publicKey) throw new Error("Wallet not connected");

    const gameKeypair = Keypair.generate();
    const treasury = this.getTreasuryPda();
    const userStats = this.getUserStatsPda(this.wallet.publicKey as PublicKey);

    const gameType = 1;
    const choice = choiceIndex;
    const amount = new BN(amountLamports);

    const txSig = await this.program.methods
      .placeBet(gameType, choice, amount)
      .accounts({
        player: this.wallet.publicKey,
        treasury,
        game: gameKeypair.publicKey,
        userStats,
        systemProgram: SystemProgram.programId,
      })
      .signers([gameKeypair])
      .rpc();

    return { txSig, gamePubkey: gameKeypair.publicKey };
  }

  async placeBetLuckyWheel(amountLamports: number) {
    if (!this.wallet.publicKey) throw new Error("Wallet not connected");

    const gameKeypair = Keypair.generate();
    const treasury = this.getTreasuryPda();
    const userStats = this.getUserStatsPda(this.wallet.publicKey as PublicKey);

    const gameType = 2;
    const choice = 0;
    const amount = new BN(amountLamports);

    const txSig = await this.program.methods
      .placeBet(gameType, choice, amount)
      .accounts({
        player: this.wallet.publicKey,
        treasury,
        game: gameKeypair.publicKey,
        userStats,
        systemProgram: SystemProgram.programId,
      })
      .signers([gameKeypair])
      .rpc();

    return { txSig, gamePubkey: gameKeypair.publicKey };
  }

  async resolveGame(gamePubkey: PublicKey) {
    if (!this.wallet.publicKey) throw new Error("Wallet not connected");

    const treasury = this.getTreasuryPda();
    const userStats = this.getUserStatsPda(this.wallet.publicKey as PublicKey);

    const txSig = await this.program.methods
      .resolveGame()
      .accounts({
        player: this.wallet.publicKey,
        treasury,
        game: gamePubkey,
        userStats,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const game: any = await this.program.account.game.fetch(gamePubkey);

    return { txSig, game };
  }

  decodeTaiXiuDice(resultBytes: number[]): [number, number, number] {
    const d1 = (resultBytes[0] % 6) + 1;
    const d2 = (resultBytes[1] % 6) + 1;
    const d3 = (resultBytes[2] % 6) + 1;
    return [d1, d2, d3];
  }

  decodeBauCua(resultBytes: number[]): number[] {
    const s1 = resultBytes[0] % 6;
    const s2 = resultBytes[1] % 6;
    const s3 = resultBytes[2] % 6;
    return [s1, s2, s3];
  }

  decodeLuckyWheel(resultBytes: number[], amountLamports: number) {
    if (resultBytes.length < 4) {
      return { index: 0, payoutLamports: 0, multiplierBps: 0 };
    }

    const bytes = Uint8Array.from(resultBytes.slice(0, 4));
    const view = new DataView(bytes.buffer);
    const value = view.getUint32(0, true);

    const segments = [
      { multiplierBps: 0, weight: 20 },
      { multiplierBps: 5_000, weight: 30 },
      { multiplierBps: 10_000, weight: 25 },
      { multiplierBps: 15_000, weight: 12 },
      { multiplierBps: 20_000, weight: 7 },
      { multiplierBps: 30_000, weight: 4 },
      { multiplierBps: 50_000, weight: 1 },
      { multiplierBps: 100_000, weight: 1 },
    ];

    const totalWeight = 100;
    const target = value % totalWeight;

    let cumulative = 0;
    let index = 0;
    for (let i = 0; i < segments.length; i++) {
      cumulative += segments[i].weight;
      if (target < cumulative) {
        index = i;
        break;
      }
    }

    const seg = segments[index];
    const payoutLamports = Math.floor((amountLamports * seg.multiplierBps) / 10_000);

    return {
      index,
      payoutLamports,
      multiplierBps: seg.multiplierBps,
    };
  }
}
