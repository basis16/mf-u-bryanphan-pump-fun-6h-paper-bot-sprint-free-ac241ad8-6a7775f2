// Determinism + entry-signal unit test for FlowRide (strategy.ts).
// No network, no harness: it drives the strategy directly through the SDK's
// BotState with synthetic batches, runs the same batch sequence twice from
// scratch, and asserts the two runs produce byte-identical orders and that the
// entry signal fires on a tape with strong accelerating buy pressure.
//
// Run: node tests/determinism.test.ts (Node 22.18+ strips the types as-is).
import assert from 'node:assert';
import { BotState, type Batch, type Hello } from '../vendor/makefun-bot.ts';
import { createStrategy, DEFAULT_PARAMS } from '../strategy.ts';

const MINT = '7FX3mAuWS5VcLVs1UxJ8U2kN4Uq5LcYKtWERXyEXpump';
const LAMPORTS = 1_000_000_000n;

const hello: Hello = {
  type: 'hello',
  protocol: 'agent-fun/replay/v2',
  seed: '12345',
  universe: {
    program: '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P',
    quote: 'SOL',
    mayhem: 'excluded',
    exclude_cashback: true,
    sample: { hash: 'sha256', modulus: 16, residue: 0 },
  },
  capital: { lamports: '10000000000' },
  caps: { max_open_positions: 5, max_order_bps_of_real_reserve: 100, max_orders_per_batch: 16, shorts: false, leverage: false },
  latency_slots: 2,
  fees: { protocol_bps_fallback: 95, creator_bps_fallback: 30, base_fee_lamports: '5000', priority_fee_lamports: '100000', failed_tx_bps: 200 },
};

const account = { cash_lamports: '10000000000', positions: [] as never[] };

function trade(slot: number, user: string, price: number, sol: number, isBuy: boolean): Record<string, unknown> {
  const vt = 1_000_000_000_000_000n;
  const vq = BigInt(Math.round(price * 1e15));
  return {
    event: 'TradeEvent',
    mint: MINT,
    slot,
    signature: `sig${slot}`,
    block_time: 1793600000 + slot,
    chain_seq: slot,
    sol_amount: String(Math.round(sol * 1e9)),
    token_amount: '1000000000',
    is_buy: isBuy,
    user,
    timestamp: '1793600000',
    virtual_sol_reserves: vq.toString(),
    virtual_token_reserves: vt.toString(),
    real_sol_reserves: '10000000000',
    real_token_reserves: '900000000000000',
    fee_recipient: '11111111111111111111111111111111',
    fee_basis_points: '95',
    fee: '0',
    creator: '11111111111111111111111111111111',
    creator_fee_basis_points: '30',
    creator_fee: '0',
    track_volume: false,
    total_unclaimed_tokens: '0',
    total_claimed_tokens: '0',
    current_sol_volume: '0',
    last_update_timestamp: '0',
    ix_name: 'buy',
    mayhem_mode: false,
    cashback_fee_basis_points: '0',
    cashback: '0',
    buyback_fee_basis_points: '0',
    buyback_fee: '0',
    shareholders: [],
    quote_mint: '11111111111111111111111111111111',
    quote_amount: '0',
    virtual_quote_reserves: vq.toString(),
    real_quote_reserves: '10000000000',
    holder_rewards_bps: '0',
    holder_rewards: '0',
    creator_fee_unclaimed: '0',
  };
}

function batch(seq: number, slot: number, events: Record<string, unknown>[]): Batch {
  return { type: 'batch', seq, slot, events: events as never, marks: [], fills: [], account };
}

function buildBatches(): Batch[] {
  const batches: Batch[] = [];
  batches.push(
    batch(0, 1000, [
      {
        event: 'CreateEvent',
        name: 'Test',
        symbol: 'TEST',
        uri: '',
        mint: MINT,
        bonding_curve: '11111111111111111111111111111111',
        user: '11111111111111111111111111111111',
        creator: '11111111111111111111111111111111',
        timestamp: '1793600000',
        virtual_token_reserves: '1000000000000000',
        virtual_sol_reserves: '30000000000',
        real_token_reserves: '1000000000000000',
        token_total_supply: '1000000000000000',
        token_program: '11111111111111111111111111111111',
        is_mayhem_mode: false,
        is_cashback_enabled: false,
        quote_mint: '11111111111111111111111111111111',
        virtual_quote_reserves: '30000000000',
        creator_fee_bps: '0',
        is_holder_reward: false,
        depth: 0,
        slot: 1000,
        signature: 'sig-create',
        block_time: 1793601000,
        chain_seq: 0,
      },
    ]),
  );
  // Ten buys from ten distinct wallets, 0.6 SOL each, price rising 1.00e-4 -> 1.10e-4.
  // The entry is evaluated on each batch the coin trades in, so it fires once the
  // tape holds 9 qualifying buys (at the 9th or 10th trade).
  for (let i = 0; i < 10; i++) {
    const slot = 1601 + i;
    const price = 1.0e-4 * (1 + 0.01 * i);
    batches.push(batch(1 + i, slot, [trade(slot, `buyer${i}111111111111111111111111111111`, price, 0.6, true)]));
  }
  return batches;
}

function runOnce(): string[] {
  const state = new BotState(hello);
  // Pacing probes off for this test so the entry signal itself is what fires.
  const strategy = createStrategy({ ...DEFAULT_PARAMS, targetCoins: 0, targetFills: 0 });
  const lines: string[] = [];
  for (const b of buildBatches()) {
    state.applyBatch(b);
    const orders = strategy.onBatch(state, b);
    // Validate through the shim exactly as runBot does.
    const checked = state.toOrders(orders);
    lines.push(JSON.stringify(checked));
    state.recordOrders(checked);
  }
  return lines;
}

const first = runOnce();
const second = runOnce();
assert.deepStrictEqual(first, second, 'two identical runs must produce identical orders');
const allOrders = first.flatMap((line) => JSON.parse(line) as { side: string; mint: string; quote_lamports?: string }[]);
const buys = allOrders.filter((o) => o.side === 'buy');
assert.ok(buys.length >= 1, `expected the entry signal to fire, got orders: ${JSON.stringify(allOrders)}`);
assert.strictEqual(buys[0]!.quote_lamports, '80000000', 'first buy should be the 0.08 SOL initial tranche');
assert.ok(allOrders.every((o) => o.mint === MINT), 'all orders must be on the test mint');
console.log(`determinism OK: ${first.length} batches, identical orders across 2 runs, ${buys.length} buy(s), first buy ${buys[0]!.quote_lamports} lamports`);
