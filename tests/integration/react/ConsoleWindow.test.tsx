// @vitest-environment jsdom
/**
 * Integration: in-editor console
 *   user script -> GameConsole -> consoleStore (zustand) -> <ConsoleWindow/>
 *   + user interactions (filter text, level toggles, clear)
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConsoleWindow from '@/components/editor/ConsoleWindow';
import GameConsole from '@/engine/GameConsole';
import { useConsoleStore } from '@/stores/consoleStore';

beforeAll(() => {
  // jsdom does not implement scrolling; the component auto-scrolls to the end
  Element.prototype.scrollIntoView = () => {};
});

const messages = (container: HTMLElement) =>
  [...container.querySelectorAll('.console-window__message')].map(
    (m) => m.textContent,
  );

describe('<ConsoleWindow /> (integration)', () => {
  beforeEach(() => {
    useConsoleStore.setState({ logs: [] });
    GameConsole.log('Player spawned');
    GameConsole.warn('Low health');
    GameConsole.error('NavMesh missing');
    GameConsole.log('Level loaded');
  });

  it('renders every message logged through GameConsole with its level', () => {
    const { container } = render(<ConsoleWindow />);

    expect(messages(container)).toEqual([
      'Player spawned',
      'Low health',
      'NavMesh missing',
      'Level loaded',
    ]);
    expect(
      container.querySelector('.console-window__entry--warn'),
    ).toHaveTextContent('Low health');
  });

  it('shows per-level counters on the filter buttons', () => {
    render(<ConsoleWindow />);
    expect(screen.getByTitle('Logs (2)')).toBeInTheDocument();
    expect(screen.getByTitle('Warnings (1)')).toBeInTheDocument();
    expect(screen.getByTitle('Errors (1)')).toBeInTheDocument();
  });

  it('updates live when a script logs while the console is open', () => {
    const { container } = render(<ConsoleWindow />);
    act(() => GameConsole.error('Script crashed'));

    expect(messages(container)).toContain('Script crashed');
    expect(screen.getByTitle('Errors (2)')).toBeInTheDocument();
  });

  it('text filter shows only matching messages', async () => {
    const user = userEvent.setup();
    const { container } = render(<ConsoleWindow />);

    await user.type(screen.getByPlaceholderText('Filter messages...'), 'Level');

    expect(messages(container)).toEqual(['Level loaded']);
  });

  it('level toggles hide and show messages of that level', async () => {
    const user = userEvent.setup();
    const { container } = render(<ConsoleWindow />);

    await user.click(screen.getByTitle('Logs (2)'));
    expect(messages(container)).toEqual(['Low health', 'NavMesh missing']);

    await user.click(screen.getByTitle('Warnings (1)'));
    expect(messages(container)).toEqual(['NavMesh missing']);

    await user.click(screen.getByTitle('Logs (2)'));
    expect(messages(container)).toEqual([
      'Player spawned',
      'NavMesh missing',
      'Level loaded',
    ]);
  });

  it('the active state of a level toggle is reflected in its CSS class', async () => {
    const user = userEvent.setup();
    render(<ConsoleWindow />);
    const btn = screen.getByTitle('Errors (1)');

    expect(btn).toHaveClass('console-window__level-filter--active');
    await user.click(btn);
    expect(btn).not.toHaveClass('console-window__level-filter--active');
  });

  it('Clear console empties the list and the store', async () => {
    const user = userEvent.setup();
    const { container } = render(<ConsoleWindow />);

    await user.click(screen.getByTitle('Clear console'));

    expect(messages(container)).toEqual([]);
    expect(useConsoleStore.getState().logs).toEqual([]);
    const filters = container.querySelector('.console-window__level-filters')!;
    expect(within(filters as HTMLElement).getAllByText('0')).toHaveLength(3);
  });

  it('typing in the filter does not propagate key events to the editor shortcuts', async () => {
    const user = userEvent.setup();
    let editorGotKey = false;
    document.addEventListener('keydown', () => (editorGotKey = true));
    render(<ConsoleWindow />);

    await user.type(screen.getByPlaceholderText('Filter messages...'), 'z');

    expect(editorGotKey).toBe(false);
  });
});
