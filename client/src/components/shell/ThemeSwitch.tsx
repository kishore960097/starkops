import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle Light or Dark Theme"
      className="silver-pill inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[12px] font-semibold text-light-ink dark:text-dark-ink whitespace-nowrap cursor-pointer"
    >
      {isDark ? (
        <Moon className="w-3.5 h-3.5 text-ruby-400" />
      ) : (
        <Sun className="w-3.5 h-3.5 text-amber-500" />
      )}
      <span className="hidden sm:inline">{isDark ? 'Dark' : 'Light'}</span>
    </button>
  );
}
