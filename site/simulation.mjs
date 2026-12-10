export const order = Object.freeze({ id: 'DEMO-1042', result: '运输中，预计明天送达。' });
export const policies = Object.freeze({ always: '每步强制', first: '仅首步强制' });
export const actions = Object.freeze({ tool: '查询物流', answer: '输出答复' });

export function createRun(limit) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 8) {
    throw new RangeError('Step limit must be an integer from 1 to 8.');
  }
  return { limit, history: [], calls: 0, status: 'ready' };
}

export function step(run, policy, prediction = null) {
  if (run.status !== 'ready') return run;
  if (!Object.hasOwn(policies, policy)) throw new RangeError('Unknown tool policy.');
  if (prediction !== null && !Object.hasOwn(actions, prediction)) {
    throw new RangeError('Unknown prediction.');
  }

  const number = run.history.length + 1;
  const action = policy === 'always' || number === 1 ? 'tool' : 'answer';
  const calls = run.calls + Number(action === 'tool');
  const reason = action === 'answer'
    ? '本步允许回答，已有物流结果。'
    : '本步强制调用工具。';
  const event = { number, policy, action, calls, reason, correct: prediction === null ? null : prediction === action };

  let status = 'ready';
  if (action === 'answer') status = 'answered';
  else if (number === run.limit) status = 'limit';

  return { ...run, history: [...run.history, event], calls, status };
}
