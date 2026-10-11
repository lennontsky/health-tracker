// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useState } from 'react';
import { FamilyMemberNavigator, type NavigatorSubject } from './FamilyMemberNavigator';

const subjects: NavigatorSubject[] = [
  { subjectId: 'user-1', subjectName: 'Eu Zinho', subjectType: 'member' },
  { subjectId: 'user-2', subjectName: 'Bob', subjectType: 'member' },
  { subjectId: 'pet-1', subjectName: 'Pingado Zinho', subjectType: 'pet' },
];

function Controlled({ initial = 0 }: { initial?: number }) {
  const [index, setIndex] = useState(initial);
  return <FamilyMemberNavigator subjects={subjects} activeIndex={index} onChange={setIndex} />;
}

const activeName = () => screen.getByTestId('active-subject-name').textContent;

describe('FamilyMemberNavigator', () => {
  afterEach(() => cleanup());

  it('exibe o familiar ativo e a posição na lista', () => {
    render(<Controlled />);
    expect(activeName()).toBe('Eu Zinho');
    expect(screen.getByText('(1/3)')).toBeTruthy();
  });

  it('avança para o próximo familiar e volta ao primeiro após o último (circular)', () => {
    render(<Controlled />);
    const next = screen.getByLabelText('Próximo familiar');

    fireEvent.click(next);
    expect(activeName()).toBe('Bob');
    fireEvent.click(next);
    expect(activeName()).toBe('Pingado Zinho');
    fireEvent.click(next);
    expect(activeName()).toBe('Eu Zinho');
  });

  it('volta do primeiro familiar para o último (circular)', () => {
    render(<Controlled />);
    fireEvent.click(screen.getByLabelText('Familiar anterior'));
    expect(activeName()).toBe('Pingado Zinho');
  });

  it('chama onChange com o índice correto', () => {
    const onChange = vi.fn();
    render(<FamilyMemberNavigator subjects={subjects} activeIndex={1} onChange={onChange} />);

    fireEvent.click(screen.getByLabelText('Próximo familiar'));
    expect(onChange).toHaveBeenLastCalledWith(2);

    fireEvent.click(screen.getByLabelText('Familiar anterior'));
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('desabilita as setas quando há apenas um familiar', () => {
    render(
      <FamilyMemberNavigator subjects={[subjects[0]]} activeIndex={0} onChange={vi.fn()} />,
    );
    expect((screen.getByLabelText('Próximo familiar') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('Familiar anterior') as HTMLButtonElement).disabled).toBe(true);
  });

  it('não renderiza nada sem familiares', () => {
    const { container } = render(
      <FamilyMemberNavigator subjects={[]} activeIndex={0} onChange={vi.fn()} />,
    );
    expect(container.innerHTML).toBe('');
  });
});
