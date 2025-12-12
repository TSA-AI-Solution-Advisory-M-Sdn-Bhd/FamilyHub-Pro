import React from 'react';
import { ViewState } from '../types';
import { Home, Calendar, Package, Receipt, MessageCircle, Bot } from 'lucide-react';

interface NavigationProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
}

const Navigation: React.FC<NavigationProps> = ({ currentView, onChangeView }) => {
  const navItems = [
    { view: ViewState.HOME, icon: Home, label: 'Home' },
    { view: ViewState.CALENDAR, icon: Calendar, label: 'Calendar' },
    { view: ViewState.INVENTORY, icon: Package, label: 'Inventory' },
    { view: ViewState.BILLS, icon: Receipt, label: 'Bills' },
    { view: ViewState.AI_ASSISTANT, icon: Bot, label: 'AI Helper' },
    { view: ViewState.CHAT, icon: MessageCircle, label: 'Chat' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 shadow-lg pb-safe z-50">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = currentView === item.view;
          return (
            <button
              key={item.view}
              onClick={() => onChangeView(item.view)}
              className={`flex flex-col items-center justify-center w-full h-full transition-colors duration-200 ${
                isActive ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] mt-1 font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default Navigation;