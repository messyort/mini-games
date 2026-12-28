import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const resourcesDir = path.join(root, 'src', 'games', 'texas-holdem', 'resources');
const outputPath = path.join(root, 'src', 'games', 'texas-holdem', 'open-ranges.js');
const positionOrder = ['UTG', 'HJ', 'CO', 'BTN', 'SB'];
const positionIds = {
  UTG: 'utg',
  HJ: 'hj',
  CO: 'co',
  BTN: 'btn',
  SB: 'sb',
};

function comboCount(hand) {
  if (hand.length === 2) return 6;
  return hand.endsWith('s') ? 4 : 12;
}

function actionForColor([red, green, blue]) {
  if (blue > red && blue > green) return 'fold';
  if (green > red && green > blue) return 'call';
  return 'raise';
}

function parseCells(html) {
  const start = html.indexOf('data-tst="range_table_left"');
  const end = html.indexOf('data-tst="range_table_right"');
  if (start < 0 || end < 0) return null;

  const table = html.slice(start, end);
  const hands = {};

  for (const match of table.matchAll(
    /data-tst="range_table_cell_0_([A-Za-z0-9]+)"[^>]*style="([^"]*)"/g,
  )) {
    const hand = match[1];
    const style = match[2];
    const colors = [
      ...style.matchAll(
        /linear-gradient\(to right,\s*rgb\((\d+),\s*(\d+),\s*(\d+)\)/g,
      ),
    ].map((color) => [Number(color[1]), Number(color[2]), Number(color[3])]);
    const sizeMatch = style.match(/background-size:\s*([^;]+)/);
    const sizes = sizeMatch
      ? sizeMatch[1].split(',').map((size) => Number.parseFloat(size))
      : [];

    if (colors.length === 0 || colors.length !== sizes.length) {
      throw new Error(`Cannot parse ${hand}: ${style}`);
    }

    const actions = { raise: 0, call: 0, fold: 0 };
    let previous = 0;

    for (let index = 0; index < colors.length; index += 1) {
      const width = Math.max(0, sizes[index] - previous);
      actions[actionForColor(colors[index])] += width;
      previous = sizes[index];
    }

    hands[hand] = {
      raise: Number(actions.raise.toFixed(2)),
      call: Number(actions.call.toFixed(2)),
      fold: Number(actions.fold.toFixed(2)),
    };
  }

  return hands;
}

function parseActionBar(html) {
  return [...html.matchAll(
    /data-tst="action_(R[^"]+)"[^>]*>.*?sab_btn_name_bet_big">([^<]+)/gs,
  )].map((match) => ({
    id: match[1],
    name: match[2].trim(),
  }));
}

function parsePosition(html) {
  const active = html.match(/data-tst="hs_\d+_preflop_([A-Z]+)_active"/);
  return active?.[1] ?? null;
}

function parseSolution(html) {
  return html.match(/data-tst="gmf_gwiz_([^"]+)"/)?.[1] ?? '';
}

function totalsFor(hands) {
  const totals = { raise: 0, call: 0, fold: 0 };
  let combos = 0;

  for (const [hand, actions] of Object.entries(hands)) {
    const weight = comboCount(hand);
    combos += weight;
    totals.raise += (actions.raise / 100) * weight;
    totals.call += (actions.call / 100) * weight;
    totals.fold += (actions.fold / 100) * weight;
  }

  return {
    totals: Object.fromEntries(
      Object.entries(totals).map(([key, value]) => [key, Number((value / 1326 * 100).toFixed(2))]),
    ),
    combos: Object.fromEntries(
      Object.entries(totals).map(([key, value]) => [key, Number(value.toFixed(2))]),
    ),
    combosTotal: combos,
  };
}

const files = ['utg.txt', 'hj.txt', 'co.txt', 'btn.txt', 'sb.txt'];
const found = new Map();
const diagnostics = [];
let solutionId = '';

for (const file of files) {
  const html = await readFile(path.join(resourcesDir, file), 'utf8');

  if (!html.trim()) {
    diagnostics.push(`${file}: 空文件，跳过`);
    continue;
  }

  const position = parsePosition(html);
  const hands = parseCells(html);

  if (!position || !hands) {
    diagnostics.push(`${file}: 没有找到当前位置或范围表，跳过`);
    continue;
  }

  if (found.has(position)) {
    diagnostics.push(`${file}: 当前页面仍是 ${position}，与已有页面重复，跳过`);
    continue;
  }

  if (Object.keys(hands).length !== 169) {
    throw new Error(`${file}: expected 169 hands, got ${Object.keys(hands).length}`);
  }

  for (const [hand, actions] of Object.entries(hands)) {
    const sum = actions.raise + actions.call + actions.fold;
    if (Math.abs(sum - 100) > 0.03) {
      throw new Error(`${file}/${hand}: action frequencies sum to ${sum}`);
    }
  }

  const aggregate = totalsFor(hands);
  if (aggregate.combosTotal !== 1326) {
    throw new Error(`${file}: combos add up to ${aggregate.combosTotal}, expected 1326`);
  }

  const actionBar = parseActionBar(html);
  const raiseName = actionBar.find((action) => action.name.startsWith('Raise'))?.name ?? 'Raise 2.5';
  const raiseSize = raiseName.replace('Raise ', '');
  const isSmallBlind = position === 'SB';
  solutionId ||= parseSolution(html);

  found.set(position, {
    id: positionIds[position],
    label: position,
    available: true,
    raiseLabel: `Open ${raiseSize}x`,
    callLabel: isSmallBlind ? 'Call / Limp' : null,
    raiseSize,
    totals: aggregate.totals,
    combos: aggregate.combos,
    hands,
  });
}

const orderedPositions = positionOrder.map((label) => {
  const id = positionIds[label];

  if (found.has(label)) return found.get(label);

  return {
    id,
    label,
    available: false,
    reason: label === 'BTN'
      ? 'btn.txt 与 co.txt 完全相同，当前还没有 BTN 页面数据。'
      : '尚未提供该位置的数据。',
  };
});

const output = `/**
 * Generated by scripts/extract-open-ranges.mjs from local GTOWizard page
 * snapshots in ./resources. Re-run that script after replacing a snapshot.
 *
 * Each hand value is { raise, call, fold } in percent of that hand class.
 * \`call\` at SB is the limp/complete action.
 */
export const OPEN_RANGE_META = Object.freeze(${JSON.stringify(
  {
    solution: solutionId,
    game: '6max Cash',
    stack: 100,
    stakes: 'NL25',
    style: 'General',
    source: '本地保存的 GTOWizard 6max General 100bb NL25 页面',
    extractedAt: '2026-12-28',
  },
  null,
  2,
)});

export const OPEN_RANGES = Object.freeze(${JSON.stringify(orderedPositions, null, 2)});
`;

await writeFile(outputPath, output, 'utf8');

console.log(`Wrote ${path.relative(root, outputPath)}`);
console.log(`Positions: ${orderedPositions.filter((position) => position.available).map((position) => position.label).join(', ')}`);
if (diagnostics.length > 0) {
  console.log('Skipped:');
  for (const line of diagnostics) console.log(`  ${line}`);
}
