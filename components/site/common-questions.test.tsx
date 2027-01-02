// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { CommonQuestions } from './common-questions';

afterEach(cleanup);

describe('CommonQuestions', () => {
  it('leaves out questions without an answer', () => {
    render(
      <CommonQuestions
        questions={[
          { question: 'Answered?', answer: 'Yes.' },
          { question: 'Empty?', answer: '' },
          { question: 'Only a space?', answer: ' ' },
        ]}
      />
    );
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Answered?',
    ]);
  });

  it('shows nothing when no question has an answer', () => {
    const { container } = render(
      <CommonQuestions questions={[{ question: 'Empty?', answer: '' }]} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('opens and closes by keyboard, and says which it is', async () => {
    const user = userEvent.setup();
    render(
      <CommonQuestions
        questions={[
          { question: 'First?', answer: 'One.' },
          { question: 'Second?', answer: 'Two.' },
        ]}
      />
    );
    const first = screen.getByRole('button', { name: 'First?', expanded: false });
    expect(screen.getByRole('heading', { level: 3, name: 'First?' })).toBeTruthy();

    await user.tab();
    expect(document.activeElement).toBe(first);
    await user.keyboard('{Enter}');
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('region', { name: 'First?' }).textContent).toBe('One.');

    await user.tab();
    await user.keyboard(' ');
    expect(screen.getByRole('region', { name: 'Second?' }).textContent).toBe('Two.');
    expect(first.getAttribute('aria-expanded')).toBe('true');

    await user.tab({ shift: true });
    await user.keyboard(' ');
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('One.')).toBeNull();
  });
});
