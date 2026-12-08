import { finalGrade, format1 } from '../lib/grades';

function must<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }
  return element;
}

const currentInput = must<HTMLInputElement>('#current-grade');
const weightInput = must<HTMLInputElement>('#final-weight');
const estimateInput = must<HTMLInputElement>('#final-estimate');
const finalOutput = must<HTMLElement>('#result-final');
const letterOutput = must<HTMLElement>('#result-letter');
const weightOutput = must<HTMLElement>('#result-weight');
const noteOutput = must<HTMLElement>('#result-note');
const message = must<HTMLElement>('#calc-message');

function update(): void {
  const current = Number(currentInput.value);
  const weight = Number(weightInput.value);
  const estimate = Number(estimateInput.value);

  if (
    currentInput.value.trim() === '' ||
    weightInput.value.trim() === '' ||
    estimateInput.value.trim() === ''
  ) {
    message.textContent = 'Enter all three values to see a result.';
    finalOutput.textContent = '—';
    letterOutput.textContent = '—';
    weightOutput.textContent = '—';
    noteOutput.textContent = '';
    return;
  }

  if (
    !Number.isFinite(current) ||
    current < 0 ||
    current > 100 ||
    !Number.isFinite(estimate) ||
    estimate < 0 ||
    estimate > 100
  ) {
    message.textContent =
      'Current grade and final estimate must be between 0 and 100.';
    finalOutput.textContent = '—';
    letterOutput.textContent = '—';
    weightOutput.textContent = '—';
    noteOutput.textContent = '';
    return;
  }

  if (!Number.isFinite(weight) || weight < 0 || weight > 100) {
    message.textContent = 'Final weight must be between 0 and 100.';
    finalOutput.textContent = '—';
    letterOutput.textContent = '—';
    weightOutput.textContent = '—';
    noteOutput.textContent = '';
    return;
  }

  const result = finalGrade(current, weight, estimate);
  if (!result) {
    message.textContent = 'Check that all three values are numbers.';
    finalOutput.textContent = '—';
    letterOutput.textContent = '—';
    weightOutput.textContent = '—';
    noteOutput.textContent = '';
    return;
  }

  const fraction = weight / 100;
  const currentPoints = current * (1 - fraction);
  const finalPoints = estimate * fraction;

  message.textContent = '';
  finalOutput.textContent = `${format1(result.finalGrade)}%`;
  letterOutput.textContent = result.letter;
  weightOutput.textContent = `${format1(weight)}%`;
  noteOutput.textContent = `The current grade contributes ${format1(currentPoints)} points; the final contributes ${format1(finalPoints)}.`;
}

const limits: Record<string, { min: number; max: number }> = {
  'current-grade': { min: 0, max: 100 },
  'final-weight': { min: 0, max: 100 },
  'final-estimate': { min: 0, max: 100 },
};

[currentInput, weightInput, estimateInput].forEach((input) => {
  input.addEventListener('input', update);
});

document
  .querySelectorAll<HTMLButtonElement>('[data-step-target]')
  .forEach((button) => {
    button.addEventListener('click', () => {
      const targetId = button.dataset.stepTarget;
      const delta = Number(button.dataset.step);
      if (!targetId || !Number.isFinite(delta)) return;

      const input = document.getElementById(targetId);
      const limit = limits[targetId];
      if (!(input instanceof HTMLInputElement) || !limit) return;

      const base = Number.isFinite(Number(input.value)) ? Number(input.value) : 0;
      const next = Math.min(limit.max, Math.max(limit.min, base + delta));
      input.value = String(Number(next.toFixed(1)));
      update();
    });
  });

update();
