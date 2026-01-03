
import React from 'react';
import { Series } from '../types';
import { pdfService } from '../services/pdfService';

interface LibraryProps {
  seriesList: Series[];
  onSelect: (series: Series) => void;
}

export const Library: React.FC<LibraryProps> = ({ seriesList, onSelect }) => {
  if (seriesList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
        <i className="fas fa-folder-open text-6xl mb-4 opacity-20"></i>
        <p className="text-xl">Sua biblioteca está vazia.</p>
        <p className="text-sm">Gere sua primeira série para visualizá-la aqui.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
      {seriesList.map(series => (
        <div 
          key={series.id}
          className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-red-500 transition-all group cursor-pointer flex flex-col h-full"
          onClick={() => onSelect(series)}
        >
          <div className="p-6 flex-grow">
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] uppercase font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded">
                {series.genre}
              </span>
              <span className="text-[10px] text-zinc-500">
                {new Date(series.createdAt).toLocaleDateString()}
              </span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2 group-hover:text-red-400 transition-colors">
              {series.title}
            </h3>
            <p className="text-zinc-400 text-sm line-clamp-3 mb-4 italic">
              "{series.synopsis}"
            </p>
            <div className="flex gap-4 text-xs text-zinc-500">
              <span>{series.seasonsCount} Temporadas</span>
              <span>{series.episodesPerSeason} Episódios</span>
            </div>
          </div>
          
          <div className="p-4 bg-black/50 border-t border-zinc-800 flex justify-between items-center">
             <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(series);
                }}
                className="text-xs text-zinc-400 hover:text-white transition-colors"
             >
               Ver Detalhes
             </button>
             <button 
                onClick={(e) => {
                  e.stopPropagation();
                  pdfService.downloadSeries(series);
                }}
                className="bg-zinc-800 hover:bg-zinc-700 p-2 rounded text-red-500 transition-colors"
                title="Download PDF"
             >
               <i className="fas fa-file-pdf"></i>
             </button>
          </div>
        </div>
      ))}
    </div>
  );
};
