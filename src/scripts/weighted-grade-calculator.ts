import { format1, weightedAverage, type ScoreRow } from '../lib/grades';

function must<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }
  return element;
}

const rowsContainer = must<HTMLElement>('#weighted-rows');
const addButton = must<HTMLButtonElement>('#add-category');
const totalOutput = must<HTMLElement>('#result-total');
const noteOutput = must<HTMLElement>('#result-note');
const message = must<HTMLElement>('#calc-message');

function rows(): HTMLElement[] {
  return Array.from(rowsContainer.querySelectorAll<HTMLElement>('[data-row]'));
}

function renumber(): void {
  rows().forEach((row, index) => {
    const number = index + 1;
    const label = row.querySelector<HTMLElement>('[data-row-label]');
    const remove = row.querySelector<HTMLButtonElement>('[data-remove-row]');
    const name = row.querySelector<HTMLInputElement>('.name');
    const score = row.querySelector<HTMLInputElement>('.score');
    const weight = row.querySelector<HTMLInputElement>('.weight');
    const labels = row.querySelectorAll<HTMLLabelElement>('label');

    if (label) label.textContent = `Category ${number}`;
    if (remove) {
      remove.setAttribute('aria-label', `Remove category ${number}`);
      remove.disabled = rows().length <= 2;
    }
    if (name) {
      name.id = `category-${number}-name`;
      name.placeholder = 'Category name';
      if (labels[0]) labels[0].htmlFor = name.id;
    }
    if (score) {
      score.id = `category-${number}-score`;
      if (labels[1]) labels[1].htmlFor = score.id;
    }
    if (weight) {
      weight.id = `category-${number}-weight`;
      if (labels[2]) labels[2].htmlFor = weight.id;
    }
  });

  addButton.disabled = rows().length >= 8;
}

function update(): void {
  const scoreRows: ScoreRow[] = [];
  let invalidMessage = '';

  for (const row of rows()) {
    const scoreInput = row.querySelector<HTMLInputElement>('.score');
    const weightInput = row.querySelector<HTMLInputElement>('.weight');
    if (!scoreInput || !weightInput) continue;

    if (scoreInput.value.trim() === '') continue;

    const score = Number(scoreInput.value);
    const weight = weightInput.value.trim() === '' ? 0 : Number(weightInput.value);

    if (!Number.isFinite(score) || score < 0 || score > 100) {
      invalidMessage = 'Category averages must be between 0 and 100.';
      break;
    }
    if (!Number.isFinite(weight) || weight <= 0 || weight > 100) {
      invalidMessage =
        'Each category with an average needs a weight above 0 and at most 100.';
      break;
    }

    scoreRows.push({ score, weight });
  }

  if (invalidMessage) {
    message.textContent = invalidMessage;
    totalOutput.textContent = '—';
    noteOutput.textContent = 'Fix the highlighted value to see a total.';
    return;
  }

  if (scoreRows.length === 0) {
    message.textContent = '';
    totalOutput.textContent = '—';
    noteOutput.textContent =
      'Add an average to each category you want to include.';
    return;
  }

  const result = weightedAverage(scoreRows);
  if (!result) {
    message.textContent = 'Enter at least one average and a positive weight.';
    totalOutput.textContent = '—';
    noteOutput.textContent = '';
    return;
  }

  message.textContent = '';
  totalOutput.textContent = `${format1(result.average)}%`;
  noteOutput.textContent =
    Math.abs(result.totalWeight - 100) > 0.05
      ? `Weights add up to ${format1(result.totalWeight)}%, so the total is normalized to that sum.`
      : '';
}

rowsContainer.addEventListener('input', update);

rowsContainer.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const removeButton = target.closest<HTMLButtonElement>('[data-remove-row]');
  if (!removeButton) return;
  if (rows().length <= 2) return;

  const row = removeButton.closest<HTMLElement>('[data-row]');
  if (!row) return;

  row.remove();
  renumber();
  update();
});

addButton.addEventListener('click', () => {
  const currentRows = rows();
  if (currentRows.length >= 8) return;

  const lastRow = currentRows[currentRows.length - 1];
  if (!lastRow) return;

  const clone = lastRow.cloneNode(true) as HTMLElement;
  clone.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
    if (input.classList.contains('score')) input.value = '';
    if (input.classList.contains('weight')) input.value = '25';
    if (input.classList.contains('name')) input.value = '';
  });

  rowsContainer.appendChild(clone);
  renumber();
  update();

  clone.querySelector<HTMLInputElement>('.name')?.focus();
});

renumber();
update();
