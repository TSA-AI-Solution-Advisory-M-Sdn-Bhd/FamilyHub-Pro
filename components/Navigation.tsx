import React from 'react';
import { ViewState } from '../types';
import { Home, Calendar, Package, Receipt, MessageCircle, Bot, CreditCard, PieChart, Settings, Landmark, UsersRound, LucideIcon } from 'lucide-react';
import { viewToHash } from '../hooks/useHashView';
import InstallApp from './InstallApp';
import LanguageSelect from './LanguageSelect';
import SignOutButton from './SignOutButton';
import { Text, t } from '../services/i18n';

interface NavigationProps {
  currentView: ViewState;
}

interface NavItem { view: ViewState; icon: LucideIcon; label: Text }

const PRIMARY_ITEMS: NavItem[] = [
  { view: ViewState.HOME, icon: Home, label: 'Home' },
  { view: ViewState.CALENDAR, icon: Calendar, label: 'Calendar' },
  { view: ViewState.INVENTORY, icon: Package, label: 'Inventory' },
  { view: ViewState.BILLS, icon: Receipt, label: 'Bills' },
  { view: ViewState.AI_ASSISTANT, icon: Bot, label: 'AI Helper' },
  { view: ViewState.CHAT, icon: MessageCircle, label: 'Chat' },
];

// On phones these are reached from the Home screen
const SECONDARY_ITEMS: NavItem[] = [
  { view: ViewState.SUBSCRIPTIONS, icon: CreditCard, label: 'Subscriptions' },
  { view: ViewState.MEETING, icon: UsersRound, label: 'Family Meeting' },
  { view: ViewState.TAX, icon: Landmark, label: 'Income Tax' },
  { view: ViewState.PROFILE, icon: PieChart, label: 'My Profile' },
  { view: ViewState.ADMIN, icon: Settings, label: 'Admin' },
];

/** Phones and tablets */
export const BottomNav: React.FC<NavigationProps> = ({ currentView }) => (
  <nav aria-label={t('Main')} className="lg:hidden fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] max-w-lg mx-auto glass-chrome rounded-3xl z-30">
    <div className="flex justify-around items-center h-16 px-1">
      {PRIMARY_ITEMS.map(item => {
        const isActive = currentView === item.view;
        return (
          <a
            key={item.view}
            href={viewToHash(item.view)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col items-center justify-center w-full h-full transition-colors duration-200 ${
              isActive ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
            <span className="text-[10px] mt-1 font-medium whitespace-nowrap">{t(item.label)}</span>
          </a>
        );
      })}
    </div>
  </nav>
);

/** Desktop */
export const Sidebar: React.FC<NavigationProps & { language: string; onChangeLanguage: (code: string) => void }> = ({ currentView, language, onChangeLanguage }) => {
  const renderItem = (item: NavItem) => {
    const isActive = currentView === item.view;
    return (
      <a
        key={item.view}
        href={viewToHash(item.view)}
        aria-current={isActive ? 'page' : undefined}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
          isActive ? 'glass-raised text-indigo-600' : 'text-slate-600 hover:bg-white/50 hover:text-slate-900'
        }`}
      >
        <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
        {t(item.label)}
      </a>
    );
  };

  return (
    <nav aria-label={t('Main')} className="hidden lg:flex flex-col w-60 shrink-0 my-4 ml-4 glass-chrome rounded-3xl p-4 overflow-y-auto">
      <a href={viewToHash(ViewState.HOME)} className="flex items-center gap-3 px-3 py-2 mb-6">
        <img src="/favicon.svg" alt="" className="w-9 h-9" />
        <span className="font-bold text-slate-800">{t('FamilyHub Pro')}</span>
      </a>
      <div className="space-y-1">{PRIMARY_ITEMS.map(renderItem)}</div>
      <hr className="my-4 border-slate-900/10" />
      <div className="space-y-1">{SECONDARY_ITEMS.map(renderItem)}</div>
      <div className="mt-auto pt-6 space-y-3">
        <LanguageSelect value={language} onChange={onChangeLanguage} className="w-full" />
        <InstallApp />
        <SignOutButton />
      </div>
    </nav>
  );
};
