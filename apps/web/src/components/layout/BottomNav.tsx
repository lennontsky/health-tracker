import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Moon, Sun, X } from 'lucide-react';
import {
  HOME_NAV_ITEM,
  NAV_CATEGORIES,
  isCategoryActive,
  isNavItemActive,
} from './nav-items';
import { useTheme } from '../../contexts/ThemeContext';
import { useCinematicEffects } from '../../contexts/CinematicEffectsContext';

/**
 * Barra de navegação inferior categorizada, visível apenas em telas pequenas (mobile-first).
 * Em telas >= md, a navegação lateral (Sidebar) assume o lugar.
 */
export function BottomNav() {
  const { theme, toggleTheme } = useTheme();
  const { triggerEffect } = useCinematicEffects();

  const handleToggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    triggerEffect(nextTheme === 'dark' ? 'theme_to_dark' : 'theme_to_light', event);
  };
  const location = useLocation();
  const [openCategoryId, setOpenCategoryId] = useState<string | null>(null);

  const openCategory =
    NAV_CATEGORIES.find((cat) => cat.id === openCategoryId) ?? null;

  useEffect(() => {
    setOpenCategoryId(null);
  }, [location.pathname]);

  useEffect(() => {
    if (!openCategoryId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenCategoryId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openCategoryId]);

  const HomeIcon = HOME_NAV_ITEM.icon;
  const isHomeActive = isNavItemActive(location.pathname, HOME_NAV_ITEM.to);

  return (
    <>
      {openCategory && (
        <>
          <div
            data-testid="bottom-nav-backdrop"
            className="fixed inset-0 z-20 bg-slate-950/40 backdrop-blur-[1px] transition-opacity md:hidden"
            onClick={() => setOpenCategoryId(null)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Menu ${openCategory.label}`}
            data-testid={`bottom-nav-sheet-${openCategory.id}`}
            className="fixed inset-x-3 bottom-16 z-30 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xl transition-all dark:border-slate-800 dark:bg-slate-900 md:hidden"
          >
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <openCategory.icon
                  className={`h-4 w-4 shrink-0 ${openCategory.accent.activeIcon}`}
                  strokeWidth={2}
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  {openCategory.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpenCategoryId(null)}
                aria-label="Fechar menu"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="grid grid-cols-2 gap-1.5">
              {(openCategory.mobileItems ?? openCategory.items).map(
                ({ to, label, icon: ItemIcon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={() => setOpenCategoryId(null)}
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                          isActive
                            ? `${openCategory.accent.activeItem} border-transparent`
                            : 'border-slate-200/70 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <ItemIcon
                            className={`h-4 w-4 shrink-0 ${
                              isActive
                                ? openCategory.accent.activeIcon
                                : openCategory.accent.icon
                            }`}
                            strokeWidth={2}
                          />
                          <span className="truncate">{label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ),
              )}
            </ul>

            {openCategory.includeThemeToggleOnMobile && (
              <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleToggleTheme}
                  aria-label={
                    theme === 'dark'
                      ? 'Alternar para tema claro'
                      : 'Alternar para tema escuro'
                  }
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    {theme === 'dark' ? (
                      <Moon
                        className="h-4 w-4 shrink-0 text-indigo-400 transition-transform duration-300 -rotate-12"
                        strokeWidth={2}
                      />
                    ) : (
                      <Sun
                        className="h-4 w-4 shrink-0 text-amber-500 transition-transform duration-300 rotate-0"
                        strokeWidth={2}
                      />
                    )}
                    <span className="font-semibold">
                      {theme === 'dark' ? 'Modo Escuro' : 'Modo Claro'}
                    </span>
                  </div>
                  <div
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-all duration-300 ease-in-out ${
                      theme === 'dark'
                        ? 'bg-indigo-950 ring-1 ring-indigo-500/40'
                        : 'bg-gradient-to-r from-sky-300 to-amber-200 ring-1 ring-amber-300/60'
                    }`}
                  >
                    {theme === 'dark' && (
                      <>
                        <span
                          aria-hidden="true"
                          className="absolute left-1.5 top-1 h-0.5 w-0.5 rounded-full bg-indigo-100 opacity-90"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute left-3 bottom-1 h-1 w-1 rounded-full bg-amber-200/80"
                        />
                      </>
                    )}
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition-all duration-300 ease-in-out ${
                        theme === 'dark'
                          ? 'translate-x-5 bg-indigo-100 shadow-[0_0_8px_rgba(165,180,252,0.9)]'
                          : 'translate-x-0 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                      }`}
                    />
                  </div>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      <nav
        aria-label="Navegação inferior"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur transition-colors dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
      >
        <ul className="grid grid-cols-6 items-stretch py-1">
          <li>
            <NavLink
              to={HOME_NAV_ITEM.to}
              end
              onClick={() => setOpenCategoryId(null)}
              data-category="inicio"
              data-active={isHomeActive ? 'true' : 'false'}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-indigo-600 font-semibold dark:text-indigo-400'
                    : 'text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                }`
              }
            >
              {isHomeActive && (
                <span className="absolute top-0 h-0.5 w-6 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}
              <HomeIcon className="h-5 w-5 shrink-0" strokeWidth={2} />
              <span className="max-w-full truncate">{HOME_NAV_ITEM.label}</span>
            </NavLink>
          </li>

          {NAV_CATEGORIES.map((category) => {
            const CategoryIcon = category.icon;
            const sheetItems = category.mobileItems ?? category.items;
            const isDirectLink =
              sheetItems.length === 1 && !category.includeThemeToggleOnMobile;
            const isActive = isCategoryActive(location.pathname, category, {
              isMobile: true,
            });
            const isOpen = openCategoryId === category.id;

            if (isDirectLink) {
              const singleItem = sheetItems[0];
              return (
                <li key={category.id}>
                  <NavLink
                    to={singleItem.to}
                    onClick={() => setOpenCategoryId(null)}
                    data-category={category.id}
                    data-active={isActive ? 'true' : 'false'}
                    className={`relative flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-medium transition-colors ${
                      isActive
                        ? category.accent.bottomNavActive
                        : 'text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {isActive && (
                      <span
                        className={`absolute top-0 h-0.5 w-6 rounded-full ${category.accent.bottomNavIndicator}`}
                      />
                    )}
                    <CategoryIcon className="h-5 w-5 shrink-0" strokeWidth={2} />
                    <span className="max-w-full truncate">{category.mobileLabel}</span>
                  </NavLink>
                </li>
              );
            }

            return (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() =>
                    setOpenCategoryId((prev) =>
                      prev === category.id ? null : category.id,
                    )
                  }
                  aria-expanded={isOpen}
                  aria-haspopup="dialog"
                  data-category={category.id}
                  data-active={isActive ? 'true' : 'false'}
                  className={`relative flex w-full flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-medium transition-colors ${
                    isActive || isOpen
                      ? category.accent.bottomNavActive
                      : 'text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {isActive && (
                    <span
                      className={`absolute top-0 h-0.5 w-6 rounded-full ${category.accent.bottomNavIndicator}`}
                    />
                  )}
                  <CategoryIcon className="h-5 w-5 shrink-0" strokeWidth={2} />
                  <span className="max-w-full truncate">{category.mobileLabel}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
