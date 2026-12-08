// Launch Radar's page-side derivation.
//
// The page carries no ranking of its own: the board arrives ranked in data.js.
// What this file does is derive, from each row's own record, the farm plan the
// board carries and the equation the detail view shows — the same derivation
// the entry program runs, so the plan the page shows is the plan board.json
// carries, word for word, and the value the page shows is the value the board
// carries. No protocol name is ever special-cased here.
//
// This file touches no DOM when it loads: it only defines the derivation, so
// it can be checked outside a browser against board.json.

(function () {
  'use strict';

  /** A dollar figure, compact: $116B, $34.5M, $812K, $950. */
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    var abs = Math.abs(n);
    if (abs >= 1e9) return '$' + trim(n / 1e9) + 'B';
    if (abs >= 1e6) return '$' + trim(n / 1e6) + 'M';
    if (abs >= 1e3) return '$' + trim(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }

  function trim(n) {
    var s = (Math.round(n * 10) / 10).toString();
    return s;
  }

  /** A dollar figure in full, with commas: $1,234,567,890. */
  function fmtUsdFull(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /** A seven-day change: +12.3%, -4.5%, or n/a when the snapshot records none. */
  function fmtPct(x) {
    if (x === null || x === undefined || !isFinite(x)) return 'n/a';
    var sign = x > 0 ? '+' : x < 0 ? '-' : '';
    return sign + Math.abs(Math.round(x * 10) / 10) + '%';
  }

  /** An age in days: 3y 2m, 210d, or unknown. */
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) {
      var y = Math.floor(days / 365);
      var m = Math.floor((days % 365) / 30);
      return m > 0 ? y + 'y ' + m + 'm' : y + 'y';
    }
    return days + 'd';
  }

  /** A multiple: x1.24, x0.25. */
  function fmtMultiple(m) {
    return 'x' + (Math.round(m * 100) / 100).toString();
  }

  /** A factor: 1.08x, 0.90x. */
  function fmtFactor(f) {
    return (Math.round(f * 100) / 100).toString() + 'x';
  }

  /** The first chain a protocol names, or a neutral phrase. */
  function chainOf(p) {
    return p.chains && p.chains.length > 0 ? p.chains[0] : 'its main chain';
  }

  /** The capital one farm position needs, from the protocol's own TVL. */
  function capitalFor(p) {
    if (p.tvl_usd >= 5000000000) return 500;
    if (p.tvl_usd >= 1000000000) return 250;
    if (p.tvl_usd >= 100000000) return 100;
    return 50;
  }

  /** A rough gas budget for one transaction on a chain, in dollars. */
  function gasFor(chain) {
    var c = String(chain).toLowerCase();
    if (c === 'ethereum') return '$8';
    if (c === 'solana') return '$0.10';
    if (c === 'bitcoin') return '$3';
    if (c === 'tron') return '$2';
    if (c === 'binance') return '$1';
    var cheap = ['base', 'arbitrum', 'optimism', 'polygon', 'unichain', 'avalanche', 'monad', 'hyperliquid l1', 'bera', 'sonic', 'sui', 'aptos', 'sei', 'ink', 'abstract', 'zksync', 'linea', 'scroll', 'blast', 'mode', 'fraxtal'];
    if (cheap.indexOf(c) !== -1) return '$1';
    return '$3';
  }

  /** How long to hold, from the protocol's age: younger protocols need a longer window. */
  function holdDaysFor(age) {
    if (age === null || age === undefined) return 60;
    if (age < 180) return 90;
    if (age < 365) return 60;
    return 45;
  }

  /** The category's one action, in words a farmer can follow. */
  function actionFor(p, capital, chain) {
    var c = String(p.category || '').toLowerCase();
    var name = p.name;
    if (c.indexOf('lend') !== -1 || c.indexOf('cdp') !== -1 || c.indexOf('collateral') !== -1) {
      return 'Lend $' + capital + ' of USDC on ' + name + ' (' + chain + ') and leave the supply position open so it accrues interest.';
    }
    if (c.indexOf('dex') !== -1 || c.indexOf('amm') !== -1 || c.indexOf('liquidity manager') !== -1) {
      return 'Add $' + capital + ' of liquidity to ' + name + '\'s deepest pool on ' + chain + ' and keep the LP position in range.';
    }
    if (c.indexOf('bridge') !== -1 || c.indexOf('cross chain') !== -1) {
      return 'Bridge $' + capital + ' of USDC into ' + chain + ' through ' + name + ', then use the bridged funds inside the destination app it points to.';
    }
    if (c.indexOf('restak') !== -1 || c.indexOf('staking') !== -1) {
      return 'Stake $' + capital + ' of the chain\'s staking asset through ' + name + ' on ' + chain + ' and keep the receipt token in the same wallet.';
    }
    if (c.indexOf('perpetual') !== -1 || c.indexOf('derivative') !== -1 || c.indexOf('options') !== -1 || c.indexOf('basis trading') !== -1) {
      return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' (' + chain + '), open one small hedged position, and close it before funding eats the balance.';
    }
    if (c.indexOf('prediction') !== -1) {
      return 'Fund $' + capital + ' on ' + name + ' (' + chain + ') and take one small position in an open market, then settle it before the market resolves.';
    }
    if (c.indexOf('yield') !== -1 || c.indexOf('leveraged farm') !== -1 || c.indexOf('farm') !== -1) {
      return 'Deposit $' + capital + ' of USDC into ' + name + '\'s highest-TVL vault on ' + chain + ' and let the yield position compound.';
    }
    if (c.indexOf('curator') !== -1 || c.indexOf('allocator') !== -1 || c.indexOf('risk curator') !== -1) {
      return 'Deposit $' + capital + ' into a ' + name + ' curated vault on ' + chain + ' and hold the vault shares in the farming wallet.';
    }
    if (c.indexOf('rwa') !== -1 || c.indexOf('reserve') !== -1 || c.indexOf('stablecoin') !== -1 || c.indexOf('algo-stable') !== -1) {
      return 'Mint or buy $' + capital + ' of ' + name + '\'s yield-bearing asset on ' + chain + ' and hold it in the farming wallet.';
    }
    if (c.indexOf('insurance') !== -1) {
      return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy active for the full hold period.';
    }
    if (c.indexOf('launchpad') !== -1) {
      return 'Commit $' + capital + ' of USDC to ' + name + '\'s next launch allocation on ' + chain + ' and complete the allocation\'s own steps.';
    }
    if (c.indexOf('governance') !== -1 || c.indexOf('incentive') !== -1) {
      return 'Deposit $' + capital + ' on ' + name + ' (' + chain + '), vote or delegate from the farming wallet, and keep the receipt.';
    }
    if (c.indexOf('payment') !== -1 || c.indexOf('card') !== -1) {
      return 'Route $' + capital + ' of spending through ' + name + ' on ' + chain + ' from the farming wallet and keep the receipts.';
    }
    if (c.indexOf('privacy') !== -1) {
      return 'Use $' + capital + ' through ' + name + '\'s private flow on ' + chain + ' from the farming wallet and keep the transaction record.';
    }
    if (c.indexOf('index') !== -1 || c.indexOf('synthetic') !== -1 || c.indexOf('nft marketplace') !== -1 || c.indexOf('otc') !== -1) {
      return 'Buy $' + capital + ' of ' + name + '\'s index or synthetic position on ' + chain + ' and hold it in the farming wallet.';
    }
    if (c.indexOf('ai') !== -1 || c.indexOf('agent') !== -1) {
      return 'Run $' + capital + ' of activity through ' + name + '\'s agent or automation feature on ' + chain + ' and keep the run history.';
    }
    if (c.indexOf('chain') !== -1) {
      return 'Bridge $' + capital + ' of USDC to ' + chain + ' through ' + name + '\'s own route and use one app on the chain from the farming wallet.';
    }
    return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open for the full hold.';
  }

  /** One farm step flattened into the board's single string, cost and time included. */
  function stepText(step) {
    var s = step.text + ' Cost: ' + step.cost + '. Time: ' + step.time + '.';
    if (s.length > 600) s = s.slice(0, 597) + '...';
    if (s.length < 20) s = s + ' Keep the position open and re-check the protocol\'s own page.';
    return s;
  }

  /**
   * A protocol's farm plan: six steps, each an action with a cost and a time,
   * derived from the protocol's own record (category, chains, TVL, age).
   */
  function farmSteps(p, age) {
    var chain = chainOf(p);
    var capital = capitalFor(p);
    var hold = holdDaysFor(age);
    var gas = gasFor(chain);
    return [
      stepText({
        text: 'Set up a fresh wallet that holds only the funds you plan to farm, write its seed phrase on paper, and keep the phrase offline.',
        cost: 'under $3 of gas for the first transaction',
        time: '5 minutes',
      }),
      stepText({
        text: actionFor(p, capital, chain),
        cost: '$' + capital + ' of capital and about ' + gas + ' of gas on ' + chain,
        time: '15 minutes to set up',
      }),
      stepText({
        text: 'Repeat one qualifying action every week — a deposit, a borrow, a swap, a vote or a claim — from the same wallet, so the activity reads as a real user.',
        cost: 'about $2 of gas a week',
        time: '10 minutes a week',
      }),
      stepText({
        text: 'Hold the position for at least ' + hold + ' days, so the activity is counted in more than one snapshot window and not read as a one-day sybil.',
        cost: 'the $' + capital + ' stays in the position',
        time: hold + ' days',
      }),
      stepText({
        text: 'Before you touch any claim, open the protocol\'s own points or rewards page from its official channels, check the token contract address it publishes, and never pay a fee to claim.',
        cost: 'no fee to check, and never pay to claim',
        time: '10 minutes',
      }),
      stepText({
        text: 'Keep a farm log of the wallet, the dates and every transaction hash, so you can repeat the position, prove the activity, or unwind it cleanly.',
        cost: 'nothing but the log',
        time: '5 minutes',
      }),
    ];
  }

  /**
   * The implied value from the row's stored factors. The board value is
   * computed before the factors are rounded for display, so this can differ by
   * a few dollars from the stored value; the stored value is the board's.
   */
  function impliedOf(row) {
    return Math.max(1, Math.round(row.tvl_usd * row.multiple * row.growth_multiplier * row.age_multiplier));
  }

  window.RADAR_MODEL = {
    fmtUsd: fmtUsd,
    fmtUsdFull: fmtUsdFull,
    fmtPct: fmtPct,
    fmtAge: fmtAge,
    fmtMultiple: fmtMultiple,
    fmtFactor: fmtFactor,
    chainOf: chainOf,
    capitalFor: capitalFor,
    gasFor: gasFor,
    holdDaysFor: holdDaysFor,
    actionFor: actionFor,
    stepText: stepText,
    farmSteps: farmSteps,
    impliedOf: impliedOf,
  };
})();
