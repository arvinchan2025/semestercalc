import { format1, requiredFinalScore } from '../lib/grades';

function must<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }
  return element;
}

const currentInput = must<HTMLInputElement>('#current-grade');
const targetInput = must<HTMLInputElement>('#target-grade');
const weightInput = must<HTMLInputElement>('#final-weight');
const primary = must<HTMLElement>('#result-primary');
const secondary = must<HTMLElement>('#result-secondary');
const message = must<HTMLElement>('#calc-message');

function update(): void {
  const current = Number(currentInput.value);
  const target = Number(targetInput.value);
  const weight = Number(weightInput.value);

  if (
    currentInput.value.trim() === '' ||
    targetInput.value.trim() === '' ||
    weightInput.value.trim() === ''
  ) {
    message.textContent = 'Enter all three values to see a result.';
    primary.textContent = 'Enter your current grade, target, and final weight.';
    secondary.textContent = '';
    return;
  }

  if (
    !Number.isFinite(current) ||
    current < 0 ||
    current > 100 ||
    !Number.isFinite(target) ||
    target < 0 ||
    target > 100
  ) {
    message.textContent = 'Current grade and target must be between 0 and 100.';
    primary.textContent = 'Check the grade values.';
    secondary.textContent = '';
    return;
  }

  if (!Number.isFinite(weight) || weight <= 0 || weight > 100) {
    message.textContent = 'Final weight must be greater than 0 and at most 100.';
    primary.textContent = 'Check the final exam weight.';
    secondary.textContent = '';
    return;
  }

  const required = requiredFinalScore(current, target, weight);
  if (required === null) {
    message.textContent = 'Check that all three values are numbers.';
    primary.textContent = 'Enter numbers to see a result.';
    secondary.textContent = '';
    return;
  }

  message.textContent = '';

  if (required > 100) {
    primary.textContent = `You need ${format1(required - 100)} extra credit points on the final to reach ${format1(target)}%.`;
    secondary.textContent = `That equals a final exam score of ${format1(required)}%.`;
  } else if (required < 0) {
    primary.textContent = `You have already secured your target of ${format1(target)}%.`;
    secondary.textContent =
      'Scoring 0% or higher on the final keeps you at or above it.';
  } else {
    primary.textContent = `You need ${format1(required)}% on the final exam to reach ${format1(target)}%.`;
    secondary.textContent =
      'This assumes your current grade stays where it is.';
  }
}

const limits: Record<string, { min: number; max: number }> = {
  'current-grade': { min: 0, max: 100 },
  'target-grade': { min: 0, max: 100 },
  'final-weight': { min: 0.1, max: 100 },
};

[currentInput, targetInput, weightInput].forEach((input) => {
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
