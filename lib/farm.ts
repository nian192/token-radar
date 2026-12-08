// A protocol's farm plan, derived from its own record: its category decides the
// action, its first chain decides the gas note, its TVL decides the capital,
// its age decides the hold. No protocol name is ever special-cased, and the
// dashboard's page runs the same derivation, so the plan the page shows is the
// plan board.json carries, word for word.
//
// Every step states what to do, what it costs and how long it takes, because a
// plan without a cost and a time is a slogan, not a plan.

import type { FarmStep, SnapshotProtocol } from './model.ts';

/** The first chain a protocol names, or a neutral phrase. */
export function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** The capital one farm position needs, from the protocol's own TVL. */
export function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 500;
  if (p.tvl_usd >= 1_000_000_000) return 250;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** A rough gas budget for one transaction on a chain, in dollars. */
export function gasFor(chain: string): string {
  const c = chain.toLowerCase();
  if (c === 'ethereum') return '$8';
  if (c === 'solana') return '$0.10';
  if (c === 'bitcoin') return '$3';
  if (c === 'tron') return '$2';
  if (c === 'binance') return '$1';
  if (['base', 'arbitrum', 'optimism', 'polygon', 'unichain', 'avalanche', 'monad', 'hyperliquid l1', 'bera', 'sonic', 'sui', 'aptos', 'sei', 'ink', 'abstract', 'zksync', 'linea', 'scroll', 'blast', 'mode', 'fraxtal'].includes(c)) return '$1';
  return '$3';
}

/** How long to hold, from the protocol's age: younger protocols need a longer window. */
export function holdDaysFor(age: number | null): number {
  if (age === null) return 60;
  if (age < 180) return 90;
  if (age < 365) return 60;
  return 45;
}

/** The category's one action, in words a farmer can follow. */
export function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) {
    return `Lend $${capital} of USDC on ${name} (${chain}) and leave the supply position open so it accrues interest.`;
  }
  if (c.includes('dex') || c.includes('amm') || c.includes('liquidity manager')) {
    return `Add $${capital} of liquidity to ${name}'s deepest pool on ${chain} and keep the LP position in range.`;
  }
  if (c.includes('bridge') || c.includes('cross chain')) {
    return `Bridge $${capital} of USDC into ${chain} through ${name}, then use the bridged funds inside the destination app it points to.`;
  }
  if (c.includes('restak') || c.includes('staking')) {
    return `Stake $${capital} of the chain's staking asset through ${name} on ${chain} and keep the receipt token in the same wallet.`;
  }
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('options') || c.includes('basis trading')) {
    return `Deposit $${capital} of USDC as margin on ${name} (${chain}), open one small hedged position, and close it before funding eats the balance.`;
  }
  if (c.includes('prediction')) {
    return `Fund $${capital} on ${name} (${chain}) and take one small position in an open market, then settle it before the market resolves.`;
  }
  if (c.includes('yield') || c.includes('leveraged farm') || c.includes('farm')) {
    return `Deposit $${capital} of USDC into ${name}'s highest-TVL vault on ${chain} and let the yield position compound.`;
  }
  if (c.includes('curator') || c.includes('allocator') || c.includes('risk curator')) {
    return `Deposit $${capital} into a ${name} curated vault on ${chain} and hold the vault shares in the farming wallet.`;
  }
  if (c.includes('rwa') || c.includes('reserve') || c.includes('stablecoin') || c.includes('algo-stable')) {
    return `Mint or buy $${capital} of ${name}'s yield-bearing asset on ${chain} and hold it in the farming wallet.`;
  }
  if (c.includes('insurance')) {
    return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active for the full hold period.`;
  }
  if (c.includes('launchpad')) {
    return `Commit $${capital} of USDC to ${name}'s next launch allocation on ${chain} and complete the allocation's own steps.`;
  }
  if (c.includes('prediction') || c.includes('governance') || c.includes('incentive')) {
    return `Deposit $${capital} on ${name} (${chain}), vote or delegate from the farming wallet, and keep the receipt.`;
  }
  if (c.includes('payment') || c.includes('card')) {
    return `Route $${capital} of spending through ${name} on ${chain} from the farming wallet and keep the receipts.`;
  }
  if (c.includes('privacy')) {
    return `Use $${capital} through ${name}'s private flow on ${chain} from the farming wallet and keep the transaction record.`;
  }
  if (c.includes('index') || c.includes('synthetic') || c.includes('nft marketplace') || c.includes('otc')) {
    return `Buy $${capital} of ${name}'s index or synthetic position on ${chain} and hold it in the farming wallet.`;
  }
  if (c.includes('ai') || c.includes('agent')) {
    return `Run $${capital} of activity through ${name}'s agent or automation feature on ${chain} and keep the run history.`;
  }
  if (c.includes('chain')) {
    return `Bridge $${capital} of USDC to ${chain} through ${name}'s own route and use one app on the chain from the farming wallet.`;
  }
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open for the full hold.`;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time.
 * The plan is derived from the protocol's own record (category, chains, TVL,
 * age), never from a hand-written list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = gasFor(chain);
  return [
    {
      text: 'Set up a fresh wallet that holds only the funds you plan to farm, write its seed phrase on paper, and keep the phrase offline.',
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and about ${gas} of gas on ${chain}`,
      time: '15 minutes to set up',
    },
    {
      text: 'Repeat one qualifying action every week — a deposit, a borrow, a swap, a vote or a claim — from the same wallet, so the activity reads as a real user.',
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days, so the activity is counted in more than one snapshot window and not read as a one-day sybil.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: 'Before you touch any claim, open the protocol\'s own points or rewards page from its official channels, check the token contract address it publishes, and never pay a fee to claim.',
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: 'Keep a farm log of the wallet, the dates and every transaction hash, so you can repeat the position, prove the activity, or unwind it cleanly.',
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}
