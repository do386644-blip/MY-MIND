
import React from 'react';
import { User } from '../types';

interface HeaderProps {
  user: User | null;
  onLogout: () => void;
  onNavigate: (view: 'generator' | 'library') => void;
  currentView: string;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogout, onNavigate, currentView }) => {
  return (
    <header className="bg-black/80 backdrop-blur-xl border-b border-zinc-800 py-3 px-4 md:px-8 flex justify-between items-center sticky top-0 z-50">
      <div 
        className="flex items-center gap-2 cursor-pointer" 
        onClick={() => onNavigate('generator')}
      >
        <div className="bg-red-600 p-1.5 md:p-2 rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.4)]">
          <i className="fas fa-bullseye text-white text-base md:text-xl"></i>
        </div>
        <h1 className="text-lg md:text-2xl font-black tracking-tighter text-white">
          TAURUS <span className="text-red-500 hidden md:inline">OMEGA</span>
        </h1>
      </div>

      <nav className="flex items-center gap-3 md:gap-6">
        {user && (
          <>
            <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
               <button 
                 onClick={() => onNavigate('generator')}
                 className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${currentView === 'generator' ? 'bg-red-600 text-white shadow-lg' : 'text-zinc-500 hover:text-white'}`}
               >
                 <i className="fas fa-magic md:mr-2"></i>
                 <span className="hidden md:inline">Gerador</span>
               </button>
               <button 
                 onClick={() => onNavigate('library')}
                 className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${currentView === 'library' ? 'bg-red-600 text-white shadow-lg' : 'text-zinc-500 hover:text-white'}`}
               >
                 <i className="fas fa-folder-open md:mr-2"></i>
                 <span className="hidden md:inline">Acervo</span>
               </button>
            </div>
            
            <button 
              onClick={onLogout}
              className="bg-red-900/20 hover:bg-red-600 p-2.5 rounded-xl transition-all text-red-500 hover:text-white border border-red-500/20"
              title="Sair"
            >
              <i className="fas fa-power-off text-xs"></i>
            </button>
          </>
        )}
      </nav>
    </header>
  );
};
