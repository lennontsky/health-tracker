// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { UserAvatar, getInitials } from './UserAvatar';

describe('UserAvatar', () => {
  afterEach(() => {
    cleanup();
  });

  it('calcula iniciais corretamente via getInitials', () => {
    expect(getInitials('')).toBe('');
    expect(getInitials('Ana')).toBe('AN');
    expect(getInitials('João Silva')).toBe('JS');
    expect(getInitials('Maria Clara Santos')).toBe('MS');
  });

  it('renderiza imagem quando avatarUrl é fornecido', () => {
    render(<UserAvatar name="Carlos Eduardo" avatarUrl="/uploads/avatars/user.jpg" />);

    const img = screen.getByRole('img');
    expect(img).toBeDefined();
    expect(img.getAttribute('src')).toBe('/uploads/avatars/user.jpg');
    expect(img.getAttribute('alt')).toBe('Carlos Eduardo');
  });

  it('faz fallback para iniciais quando avatarUrl não é fornecido', () => {
    render(<UserAvatar name="Carlos Eduardo" />);

    expect(screen.queryByRole('img')).toBeNull();
    const initials = screen.getByTestId('user-avatar-initials');
    expect(initials.textContent).toBe('CE');
  });

  it('faz fallback para iniciais caso a imagem falhe ao carregar (onError)', () => {
    render(<UserAvatar name="Mariana Lima" avatarUrl="/uploads/avatars/quebrada.jpg" />);

    const img = screen.getByRole('img');
    fireEvent.error(img);

    expect(screen.queryByRole('img')).toBeNull();
    const initials = screen.getByTestId('user-avatar-initials');
    expect(initials.textContent).toBe('ML');
  });

  it('faz fallback para ícone genérico quando nem nome nem avatarUrl são informados', () => {
    render(<UserAvatar name="" />);

    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByTestId('user-avatar-initials')).toBeNull();
    expect(screen.getByTestId('user-avatar-fallback-icon')).toBeDefined();
  });

  it('aplica classes de tamanho corretamente', () => {
    const { rerender } = render(<UserAvatar name="Ana" size="sm" />);
    expect(screen.getByTestId('user-avatar').className).toContain('h-8 w-8');

    rerender(<UserAvatar name="Ana" size="lg" />);
    expect(screen.getByTestId('user-avatar').className).toContain('h-14 w-14');

    rerender(<UserAvatar name="Ana" size="xl" />);
    expect(screen.getByTestId('user-avatar').className).toContain('h-20 w-20');
  });
});
