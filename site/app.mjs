import { actions, createRun, order, policies, step } from './simulation.mjs';

const byId = id => document.getElementById(id);
const policy = byId('policy');
const budget = byId('limit');
const forecast = byId('forecast');
const advance = byId('advance');
const reset = byId('reset');
const history = byId('history');
const describePolicy = {
  always: '每次模型决策都要求调用物流工具。',
  first: '先查询物流，后续步骤允许输出答复。',
};
const statusText = {
  ready: '可执行',
  limit: '步数耗尽',
  answered: '已完成',
};

let run = createRun(Number(budget.value));
byId('order').textContent = order.id;

function render() {
  const steps = run.history.length;
  const last = run.history.at(-1);
  const stopped = run.status !== 'ready';

  byId('steps').textContent = steps;
  byId('calls').textContent = run.calls;
  byId('remaining').textContent = run.limit - steps;
  byId('status').textContent = statusText[run.status];
  byId('status').dataset.state = run.status;
  byId('policy-description').textContent = describePolicy[policy.value];
  budget.disabled = steps > 0;
  policy.disabled = stopped;
  forecast.disabled = stopped;
  advance.disabled = stopped;
  advance.textContent = stopped ? '已停止' : `执行第 ${steps + 1} 步`;

  let feedback = '等待执行第一步';
  if (last) {
    feedback = `第 ${steps} 步 · ${actions[last.action]}`;
    if (last.correct !== null) feedback += last.correct ? ' · 预测正确' : ' · 预测有误';
    if (stopped) feedback += ` · ${statusText[run.status]}`;
  }
  byId('feedback').textContent = feedback;

  byId('result').textContent = run.calls
    ? `工具返回 · ${order.result}`
    : '物流结果将在首次查询后显示。';
  const answer = byId('answer');
  answer.hidden = run.status !== 'answered';
  answer.textContent = answer.hidden ? '' : `最终答复 · 您的订单${order.result}`;
}

function appendEvent(event) {
  const row = document.createElement('li');
  const title = document.createElement('strong');
  const note = document.createElement('span');
  const counts = document.createElement('span');
  title.textContent = actions[event.action];
  note.textContent = `${policies[event.policy]} · ${event.reason}`;
  counts.textContent = `模型 ${event.number} / 工具 ${event.calls}`;
  counts.className = 'event-counts';
  row.append(title, note, counts);
  history.append(row);
}

budget.addEventListener('change', () => {
  run = createRun(Number(budget.value));
  render();
});

policy.addEventListener('change', () => {
  byId('policy-description').textContent = describePolicy[policy.value];
});

advance.addEventListener('click', () => {
  const prediction = forecast.querySelector('input:checked');
  run = step(run, policy.value, prediction?.value);
  if (prediction) prediction.checked = false;
  appendEvent(run.history.at(-1));
  render();
  if (run.status !== 'ready') reset.focus();
});

reset.addEventListener('click', () => {
  run = createRun(Number(budget.value));
  const prediction = forecast.querySelector('input:checked');
  if (prediction) prediction.checked = false;
  history.replaceChildren();
  render();
  policy.focus();
});

render();
