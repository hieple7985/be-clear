use anchor_lang::prelude::*;
use anchor_lang::solana_program::{
    keccak::hash,
    program::{invoke, invoke_signed},
    system_instruction,
};

declare_id!("pyjbjauZr7faCpeKwBo58rjDLLE15AtxJ7MHQ4xFEVc");

const GAME_STATUS_PENDING: u8 = 0;
const GAME_STATUS_RESOLVED: u8 = 1;

#[program]
pub mod be_clear {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let treasury = &mut ctx.accounts.treasury;
        treasury.authority = ctx.accounts.authority.key();
        treasury.total_wagered = 0;
        treasury.total_payouts = 0;
        treasury.total_games = 0;
        treasury.bump = *ctx.bumps.get("treasury").ok_or(ErrorCode::Unauthorized)?;
        Ok(())
    }

    pub fn place_bet(
        ctx: Context<PlaceBet>,
        game_type: u8,
        choice: u8,
        amount: u64,
    ) -> Result<()> {
        let player = &ctx.accounts.player;
        let treasury = &mut ctx.accounts.treasury;
        let game = &mut ctx.accounts.game;
        let user_stats = &mut ctx.accounts.user_stats;

        require!(amount > 0, ErrorCode::InvalidBetAmount);

        let transfer_ix = system_instruction::transfer(&player.key(), &treasury.key(), amount);
        invoke(
            &transfer_ix,
            &[
                player.to_account_info(),
                treasury.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;

        let clock = Clock::get()?;

        game.player = player.key();
        game.game_type = game_type;
        game.choice = choice;
        game.amount = amount;
        game.status = GAME_STATUS_PENDING;
        game.result = [0u8; 32];
        game.created_at = clock.unix_timestamp;
        game.resolved_at = 0;

        treasury.total_wagered = treasury.total_wagered.saturating_add(amount);
        treasury.total_games = treasury.total_games.saturating_add(1);

        if user_stats.user == Pubkey::default() {
            user_stats.user = player.key();
        }
        user_stats.total_games = user_stats.total_games.saturating_add(1);
        user_stats.total_wagered = user_stats.total_wagered.saturating_add(amount);

        Ok(())
    }

    pub fn resolve_game(ctx: Context<ResolveGame>) -> Result<()> {
        let player = &ctx.accounts.player;
        let treasury = &mut ctx.accounts.treasury;
        let game = &mut ctx.accounts.game;
        let user_stats = &mut ctx.accounts.user_stats;

        require!(game.player == player.key(), ErrorCode::Unauthorized);
        require!(game.status == GAME_STATUS_PENDING, ErrorCode::GameAlreadyResolved);
        require!(user_stats.user == player.key(), ErrorCode::Unauthorized);

        let clock = Clock::get()?;

        let mut seed_data = Vec::with_capacity(32 + 32 + 8 + 8);
        seed_data.extend_from_slice(&game.player.to_bytes());
        seed_data.extend_from_slice(&treasury.key().to_bytes());
        seed_data.extend_from_slice(&clock.slot.to_le_bytes());
        seed_data.extend_from_slice(&game.amount.to_le_bytes());
        let rand = hash(&seed_data).0;

        let payout = match game.game_type {
            0 => payout_taixiu(game.choice, game.amount, &rand),
            1 => payout_baucua(game.choice, game.amount, &rand),
            2 => payout_lucky_wheel(game.amount, &rand),
            _ => return Err(error!(ErrorCode::InvalidGameType)),
        };

        if payout > 0 {
            let treasury_info = treasury.to_account_info();
            require!(treasury_info.lamports() >= payout, ErrorCode::InsufficientTreasuryBalance);

            let transfer_ix = system_instruction::transfer(&treasury.key(), &player.key(), payout);

            let bump = treasury.bump;
            let seeds: &[&[u8]] = &[Treasury::SEED, &[bump]];

            invoke_signed(
                &transfer_ix,
                &[treasury_info, player.to_account_info(), ctx.accounts.system_program.to_account_info()],
                &[seeds],
            )?;
        }

        user_stats.total_payouts = user_stats.total_payouts.saturating_add(payout);
        if payout > game.amount {
            user_stats.total_wins = user_stats.total_wins.saturating_add(1);
        }

        game.status = GAME_STATUS_RESOLVED;
        game.result = rand;
        game.resolved_at = clock.unix_timestamp;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        space = Treasury::LEN,
        seeds = [Treasury::SEED],
        bump,
    )]
    pub treasury: Account<'info, Treasury>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct PlaceBet<'info> {
    #[account(mut)]
    pub player: Signer<'info>,
    #[account(
        mut,
        seeds = [Treasury::SEED],
        bump = treasury.bump,
    )]
    pub treasury: Account<'info, Treasury>,
    #[account(
        init,
        payer = player,
        space = Game::LEN,
    )]
    pub game: Account<'info, Game>,
    #[account(
        init_if_needed,
        payer = player,
        space = UserStats::LEN,
        seeds = [UserStats::SEED, player.key().as_ref()],
        bump,
    )]
    pub user_stats: Account<'info, UserStats>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ResolveGame<'info> {
    #[account(mut)]
    pub player: Signer<'info>,
    #[account(
        mut,
        seeds = [Treasury::SEED],
        bump = treasury.bump,
    )]
    pub treasury: Account<'info, Treasury>,
    #[account(mut)]
    pub game: Account<'info, Game>,
    #[account(mut)]
    pub user_stats: Account<'info, UserStats>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct Treasury {
    pub authority: Pubkey,
    pub total_wagered: u64,
    pub total_payouts: u64,
    pub total_games: u64,
    pub bump: u8,
}

#[account]
pub struct Game {
    pub player: Pubkey,
    pub game_type: u8,
    pub choice: u8,
    pub amount: u64,
    pub status: u8,
    pub result: [u8; 32],
    pub created_at: i64,
    pub resolved_at: i64,
}

#[account]
pub struct UserStats {
    pub user: Pubkey,
    pub total_games: u64,
    pub total_wagered: u64,
    pub total_payouts: u64,
    pub total_wins: u64,
}

impl Treasury {
    pub const SEED: &'static [u8] = b"treasury";
    pub const LEN: usize = 8 + 32 + 8 + 8 + 8 + 1;
}

impl Game {
    pub const LEN: usize = 8 + 32 + 1 + 1 + 8 + 1 + 32 + 8 + 8;
}

impl UserStats {
    pub const SEED: &'static [u8] = b"user_stats";
    pub const LEN: usize = 8 + 32 + 8 + 8 + 8 + 8;
}

#[error_code]
pub enum ErrorCode {
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Invalid game type")]
    InvalidGameType,
    #[msg("Invalid bet amount")]
    InvalidBetAmount,
    #[msg("Game already resolved")]
    GameAlreadyResolved,
    #[msg("Insufficient treasury balance")]
    InsufficientTreasuryBalance,
}

struct WheelSegment {
    multiplier_bps: u32,
    weight: u32,
}

const WHEEL_SEGMENTS: [WheelSegment; 8] = [
    WheelSegment {
        multiplier_bps: 0,
        weight: 20,
    },
    WheelSegment {
        multiplier_bps: 5_000,
        weight: 30,
    },
    WheelSegment {
        multiplier_bps: 10_000,
        weight: 25,
    },
    WheelSegment {
        multiplier_bps: 15_000,
        weight: 12,
    },
    WheelSegment {
        multiplier_bps: 20_000,
        weight: 7,
    },
    WheelSegment {
        multiplier_bps: 30_000,
        weight: 4,
    },
    WheelSegment {
        multiplier_bps: 50_000,
        weight: 1,
    },
    WheelSegment {
        multiplier_bps: 100_000,
        weight: 1,
    },
];

const WHEEL_TOTAL_WEIGHT: u32 = 100;

fn payout_taixiu(choice: u8, amount: u64, rand: &[u8; 32]) -> u64 {
    let d1 = (rand[0] % 6) + 1;
    let d2 = (rand[1] % 6) + 1;
    let d3 = (rand[2] % 6) + 1;

    let total = d1 + d2 + d3;
    let is_triple = d1 == d2 && d2 == d3;

    if is_triple {
        return 0;
    }

    let is_tai = total >= 11;

    let player_wins = match (choice, is_tai) {
        (0, true) => true,
        (1, false) => true,
        _ => false,
    };

    if player_wins {
        amount.saturating_mul(2)
    } else {
        0
    }
}

fn payout_baucua(choice: u8, amount: u64, rand: &[u8; 32]) -> u64 {
    let symbol = choice % 6;
    let s1 = rand[0] % 6;
    let s2 = rand[1] % 6;
    let s3 = rand[2] % 6;

    let matches = [s1, s2, s3]
        .iter()
        .filter(|&&s| s == symbol)
        .count() as u64;

    amount.saturating_mul(matches)
}

fn payout_lucky_wheel(amount: u64, rand: &[u8; 32]) -> u64 {
    let value = u32::from_le_bytes([rand[0], rand[1], rand[2], rand[3]]);
    let target = value % WHEEL_TOTAL_WEIGHT;

    let mut cumulative: u32 = 0;
    let mut index: usize = 0;

    for (i, segment) in WHEEL_SEGMENTS.iter().enumerate() {
        cumulative = cumulative.saturating_add(segment.weight);
        if target < cumulative {
            index = i;
            break;
        }
    }

    let segment = &WHEEL_SEGMENTS[index];
    let payout = (amount as u128)
        .saturating_mul(segment.multiplier_bps as u128)
        / 10_000u128;

    payout as u64
}

