import { easyGrader, format1 } from '../lib/grades';

function must<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }
  return element;
}

const totalInput = must<HTMLInputElement>('#total-questions');
const wrongInput = must<HTMLInputElement>('#wrong-answers');
const correctOutput = must<HTMLElement>('#result-correct');
const percentOutput = must<HTMLElement>('#result-percent');
const letterOutput = must<HTMLElement>('#result-letter');
const message = must<HTMLElement>('#calc-message');

function clearResults(): void {
  correctOutput.textContent = '—';
  percentOutput.textContent = '—';
  letterOutput.textContent = '—';
}

function update(): void {
  const total = Number(totalInput.value);
  const wrong = Number(wrongInput.value);

  if (
    totalInput.value.trim() === '' ||
    !Number.isInteger(total) ||
    total < 1 ||
    total > 500
  ) {
    message.textContent = 'Enter a whole-number total between 1 and 500.';
    clearResults();
    return;
  }

  if (
    wrongInput.value.trim() === '' ||
    !Number.isInteger(wrong) ||
    wrong < 0
  ) {
    message.textContent = 'Enter a whole-number count of wrong answers.';
    clearResults();
    return;
  }

  if (wrong > total) {
    message.textContent =
      'Wrong answers cannot be higher than the total questions.';
    clearResults();
    return;
  }

  const result = easyGrader(total, wrong);
  if (!result) {
    message.textContent = 'Check that both values are whole numbers.';
    clearResults();
    return;
  }

  message.textContent = '';
  correctOutput.textContent = String(result.correct);
  percentOutput.textContent = `${format1(result.percent)}%`;
  letterOutput.textContent = result.letter;
}

function step(input: HTMLInputElement, delta: number): void {
  const current = Number(input.value);
  const base = Number.isFinite(current) ? current : 0;
  const total = Number(totalInput.value);
  const max =
    input === wrongInput && Number.isFinite(total) && total > 0
      ? Math.min(500, total)
      : 500;
  const min = input === totalInput ? 1 : 0;
  const next = Math.min(max, Math.max(min, base + delta));

  input.value = String(next);
  update();
}

totalInput.addEventListener('input', update);
wrongInput.addEventListener('input', update);

document
  .querySelectorAll<HTMLButtonElement>('[data-step-target]')
  .forEach((button) => {
    button.addEventListener('click', () => {
      const targetId = button.dataset.stepTarget;
      const delta = Number(button.dataset.step);
      if (!targetId || !Number.isFinite(delta)) return;

      const target = document.getElementById(targetId);
      if (target instanceof HTMLInputElement) {
        step(target, delta);
      }
    });
  });

update();
