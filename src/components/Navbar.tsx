import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { AppView } from '../types/quiz';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const { firebaseUser, profile, signIn } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLink = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  const navItems: Array<{ label: string; view: AppView; sectionId?: string }> = [
    { label: 'Home', view: 'home' },
    { label: 'Categories', view: 'home', sectionId: 'categories-section' },
    { label: 'Java Lab', view: 'java-lab' },
    { label: 'Admin', view: 'admin' },
  ];

  const shortName =
    (profile?.displayName || firebaseUser?.displayName || firebaseUser?.email || 'Account').split(' ')[0];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-400/12 bg-[#090d20]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="cursor-pointer font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
        >
          Online Quiz
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = item.sectionId === undefined && currentView === item.view;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLink(item.view, item.sectionId)}
                className={`cursor-pointer relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-px transition-opacity ${
                    isActive ? 'bg-violet-400 opacity-100' : 'bg-violet-400/60 opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Sign In or Account button) */}
        <div className="flex items-center gap-3 shrink-0">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => handleLink('account')}
              className="btn-secondary hidden sm:inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0"
            >
              {profile?.photoUrl || firebaseUser.photoURL ? (
                <img
                  src={profile?.photoUrl ?? firebaseUser.photoURL ?? ''}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : null}
              <span className="max-w-[110px] truncate">{shortName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              className="btn-primary hidden sm:inline-flex cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden cursor-pointer items-center justify-center rounded-lg p-2 text-slate-200 hover:bg-white/10"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-400/12 bg-[#0d132b] px-5 py-4 animate-fade-in">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLink(item.view, item.sectionId)}
                className="cursor-pointer rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/8 hover:text-white"
              >
                {item.label}
              </button>
            ))}
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => handleLink('account')}
                className="btn-secondary mt-2 cursor-pointer rounded-lg px-4 py-2.5 text-center text-sm font-semibold"
              >
                My Account ({shortName})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signIn();
                }}
                className="btn-primary mt-2 cursor-pointer rounded-lg px-4 py-2.5 text-center text-sm font-semibold"
              >
                Sign In with Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
