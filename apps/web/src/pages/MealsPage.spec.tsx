// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MealsPage } from './MealsPage';

vi.mock('../features/meals/components/MealForm', () => ({
  MealForm: () => <div data-testid="meal-form">Meal Form Mock</div>,
}));

vi.mock('../features/meals/components/MealHistoryList', () => ({
  MealHistoryList: () => <div data-testid="meal-history">Meal History Mock</div>,
}));

vi.mock('../features/meals/components/MealPlannerWeekView', () => ({
  MealPlannerWeekView: () => <div data-testid="meal-planner">Meal Planner Mock</div>,
}));

vi.mock('../features/recipes/components/RecipeList', () => ({
  RecipeList: () => <div data-testid="recipe-list">Recipe List Mock</div>,
}));

vi.mock('../features/recipes/components/RecipeConverterModal', () => ({
  RecipeConverterModal: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <div data-testid="recipe-converter-modal">
        <span>Modal Conversor Mock</span>
        <button onClick={onClose}>Fechar</button>
      </div>
    ) : null,
}));

describe('MealsPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders registered meals tab by default', () => {
    render(
      <MemoryRouter>
        <MealsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Refeições & Nutrição')).toBeDefined();
    expect(screen.getByTestId('meal-form')).toBeDefined();
    expect(screen.getByTestId('meal-history')).toBeDefined();
    expect(screen.queryByTestId('recipe-list')).toBeNull();
    expect(screen.queryByTestId('meal-planner')).toBeNull();
  });

  it('switches between planner, recipes and meals tabs', () => {
    render(
      <MemoryRouter>
        <MealsPage />
      </MemoryRouter>,
    );

    // Switch to Planner
    const plannerTabBtn = screen.getByText('Planejador Semanal');
    fireEvent.click(plannerTabBtn);

    expect(screen.getByTestId('meal-planner')).toBeDefined();
    expect(screen.queryByTestId('meal-form')).toBeNull();
    expect(screen.queryByTestId('recipe-list')).toBeNull();

    // Switch to Recipes
    const recipesTabBtn = screen.getByText('Livro de Receitas');
    fireEvent.click(recipesTabBtn);

    expect(screen.getByTestId('recipe-list')).toBeDefined();
    expect(screen.queryByTestId('meal-planner')).toBeNull();
    expect(screen.queryByTestId('meal-form')).toBeNull();

    // Switch back to Registered Meals
    const mealsTabBtn = screen.getByText('Refeições Registradas');
    fireEvent.click(mealsTabBtn);

    expect(screen.getByTestId('meal-form')).toBeDefined();
    expect(screen.queryByTestId('recipe-list')).toBeNull();
    expect(screen.queryByTestId('meal-planner')).toBeNull();
  });

  it('opens and closes recipe converter modal from header action button', () => {
    render(
      <MemoryRouter>
        <MealsPage />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId('recipe-converter-modal')).toBeNull();

    const openConverterBtn = screen.getByText('Conversor de Medidas');
    fireEvent.click(openConverterBtn);

    expect(screen.getByTestId('recipe-converter-modal')).toBeDefined();

    const closeBtn = screen.getByText('Fechar');
    fireEvent.click(closeBtn);

    expect(screen.queryByTestId('recipe-converter-modal')).toBeNull();
  });
});
