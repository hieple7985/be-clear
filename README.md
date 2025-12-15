 # BE-CLEAR
 
 Mobile-first Solana Devnet dApp showcasing 3 on-chain mini-games:
 
 - **Sic Bo (Big/Small)**
 - **Animal Dice**
 - **Lucky Wheel**
 
 ## Demo
 
 **Live demo (Vercel):** https://be-clear.vercel.app/
 
 ## Solana / Anchor
 
 - **Cluster:** Devnet
 - **Program ID:** `pyjbjauZr7faCpeKwBo58rjDLLE15AtxJ7MHQ4xFEVc`
 
 ## What you can verify on-chain
 
 - Bets and results are executed on-chain.
 - The UI shows **Solscan transaction links** for each bet and result.
 - User statistics and leaderboard are derived from on-chain `UserStats`.
 
 ## Run locally
 
 ```bash
 cd app
 npm install
 npm run dev
 ```
 
 ## Repository structure
 
 - `programs/be-clear/` Anchor program
 - `app/` Vite + React frontend
