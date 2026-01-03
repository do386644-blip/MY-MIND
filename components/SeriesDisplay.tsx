
import React, { useState, useEffect } from 'react';
import { Series, Scene } from '../types';
import { pdfService } from '../services/pdfService';
import { storageService } from '../services/storageService';

interface SeriesDisplayProps {
  series: Series;
  onBack: () => void;
}

export const SeriesDisplay: React.FC<SeriesDisplayProps> = ({ series: initialSeries, onBack }) => {
  const [series, setSeries] = useState<Series>(initialSeries);
  const [activeTab, setActiveTab] = useState<'bible' | 'map' | 'script'>('script');
  const [activeSeason, setActiveSeason] = useState(0);
  const [activeEpisode, setActiveEpisode] = useState(0);
  const [editingSceneId, setEditingSceneId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<{name: string, description: string} | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      const allSeries = storageService.getAllSeries();
      const current = allSeries.find(s => s.id === series.id);
      if (current) setSeries(current);
    };
    window.addEventListener('localSeriesUpdate', handleUpdate);
    return () => window.removeEventListener('localSeriesUpdate', handleUpdate);
  }, [series.id]);

  const currentEpisode = series.seasons[activeSeason]?.episodes[activeEpisode];

  const handleStartEdit = (scene: Scene) => {
    setEditingSceneId(scene.number);
    setEditContent(scene.content);
  };

  const handleSaveEdit = (sceneNumber: number) => {
    const updatedSeries = { ...series };
    const ep = updatedSeries.seasons[activeSeason].episodes[activeEpisode];
    const sceneIdx = ep.scenes.findIndex(s => s.number === sceneNumber);
    if (sceneIdx !== -1) {
      ep.scenes[sceneIdx].content = editContent;
      const newCount = editContent.trim().split(/\s+/).filter(w => w.length > 0).length;
      ep.scenes[sceneIdx].wordCount = newCount;
      ep.totalWordCount = ep.scenes.reduce((acc, s) => acc + s.wordCount, 0);
      ep.totalDuration = Math.ceil(ep.totalWordCount / 180);
      storageService.updateSeries(updatedSeries);
      setSeries(updatedSeries);
      setEditingSceneId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-3 md:p-6 space-y-6 md:space-y-8 animate-in fade-in pb-24">
      {/* Location Modal - Enhanced Visuals */}
      {selectedLocation && (
        <div className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4 backdrop-blur-2xl" onClick={() => setSelectedLocation(null)}>
           <div 
             className="bg-zinc-950 border border-red-500/40 p-8 md:p-14 rounded-[3rem] max-w-3xl w-full shadow-[0_0_100px_rgba(220,38,38,0.2)] animate-in zoom-in slide-in-from-bottom-8 duration-500 relative overflow-hidden" 
             onClick={e => e.stopPropagation()}
           >
              {/* Background Glow */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full blur-[100px] -mr-32 -mt-32"></div>
              
              <div className="flex justify-between items-start mb-10 relative z-10">
                <div className="space-y-2">
                  <span className="text-[10px] font-black text-red-500 uppercase tracking-[0.4em]">Exploração de Localidade</span>
                  <h3 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter leading-none">{selectedLocation.name}</h3>
                </div>
                <button 
                  onClick={() => setSelectedLocation(null)} 
                  className="bg-zinc-900 hover:bg-red-600 w-12 h-12 rounded-full flex items-center justify-center transition-all group"
                  aria-label="Close modal"
                >
                  <i className="fas fa-times text-zinc-500 group-hover:text-white"></i>
                </button>
              </div>
              
              <div className="relative z-10 space-y-6">
                <div className="h-px w-full bg-gradient-to-r from-red-600/50 to-transparent"></div>
                <p className="text-zinc-300 text-base md:text-xl leading-[1.8] whitespace-pre-wrap font-medium">
                  {selectedLocation.description}
                </p>
                <div className="pt-10 flex items-center gap-4">
                  <div className="flex -space-x-2">
                     <div className="w-8 h-8 rounded-full border border-red-500/30 bg-red-600/20"></div>
                     <div className="w-8 h-8 rounded-full border border-red-500/30 bg-zinc-800"></div>
                  </div>
                  <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Ponto estratégico catalogado no Taurus Engine Crimson</span>
                </div>
              </div>
           </div>
        </div>
      )}

      {/* Header Compacto Mobile */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-zinc-900 p-6 md:p-8 rounded-[2rem] border border-zinc-800 shadow-2xl">
        <div className="flex-1 w-full">
          <button onClick={onBack} className="text-zinc-500 hover:text-white mb-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors">
            <i className="fas fa-arrow-left"></i> Voltar à Central
          </button>
          <h1 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter leading-none break-words">{series.title}</h1>
          <div className="flex items-center gap-3 mt-4 overflow-x-auto pb-2 no-scrollbar">
             <span className="shrink-0 text-red-500 text-[9px] font-black tracking-widest uppercase bg-red-500/10 px-3 py-1.5 rounded-full border border-red-500/20">
                {series.genre}
             </span>
             <span className="shrink-0 text-zinc-500 text-[9px] font-black uppercase tracking-widest whitespace-nowrap">
                Engine v9.0 Industrial
             </span>
          </div>
        </div>
        <button onClick={() => pdfService.downloadSeries(series)} className="w-full md:w-auto bg-white text-black px-8 py-4 rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl hover:bg-zinc-200 transition-all uppercase text-[10px] tracking-widest active:scale-95">
           <i className="fas fa-file-pdf"></i> PDF Master
        </button>
      </div>

      {/* Tabs Mobile-Optimized */}
      <div className="grid grid-cols-3 bg-zinc-900 p-1.5 rounded-2xl border border-zinc-800 gap-1 sticky top-16 z-40 backdrop-blur-xl">
        {['bible', 'map', 'script'].map((tab: any) => (
          <button 
            key={tab} 
            onClick={() => setActiveTab(tab)} 
            className={`py-3 px-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-red-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            {tab === 'bible' && 'Bíblia'}
            {tab === 'map' && 'Mapa'}
            {tab === 'script' && 'Script'}
          </button>
        ))}
      </div>

      {activeTab === 'script' && (
        <div className="flex flex-col lg:flex-row gap-6 md:gap-10">
           {/* Sidebar/Selector de Episódios */}
           <div className="lg:w-80 shrink-0 space-y-4">
              <div className="bg-zinc-900 p-4 md:p-6 rounded-[2rem] border border-zinc-800 shadow-xl overflow-x-auto lg:overflow-visible">
                <h3 className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-4 md:mb-6">Temporada {series.seasons[activeSeason].number}</h3>
                <div className="flex lg:flex-col gap-3">
                  {series.seasons[activeSeason]?.episodes.map((ep, idx) => {
                    const prog = Math.min(100, Math.round((ep.totalWordCount / 25000) * 100));
                    return (
                      <button 
                        key={idx} 
                        onClick={() => { setActiveEpisode(idx); setEditingSceneId(null); }} 
                        className={`shrink-0 lg:shrink w-48 lg:w-full text-left p-4 rounded-2xl transition-all border relative overflow-hidden group ${activeEpisode === idx ? 'bg-red-600 border-red-500 text-white shadow-lg' : 'bg-black border-zinc-800 text-zinc-500'}`}
                      >
                        <div className="flex justify-between items-center mb-2">
                           <span className="text-[10px] font-black uppercase tracking-tighter">EP {ep.number}</span>
                           <span className={`text-[9px] font-bold ${activeEpisode === idx ? 'text-white/80' : 'text-zinc-600'}`}>{prog}%</span>
                        </div>
                        <h4 className="text-[11px] font-black uppercase tracking-tighter truncate mb-2">{ep.title}</h4>
                        <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                           <div className={`h-full transition-all duration-500 ${activeEpisode === idx ? 'bg-white' : 'bg-red-600'}`} style={{ width: `${prog}%` }}></div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              
              {/* Métricas do Episódio Selecionado */}
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
                 <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 text-center shadow-lg">
                    <div className="text-2xl font-black text-white">{currentEpisode?.totalWordCount.toLocaleString()}</div>
                    <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest">Palavras</div>
                 </div>
                 <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 text-center shadow-lg">
                    <div className="text-2xl font-black text-red-500">{currentEpisode?.totalDuration}m</div>
                    <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest">Duração Est.</div>
                 </div>
              </div>
           </div>

           {/* Área de Leitura Mobile-Friendly */}
           <div className="flex-1 bg-white p-6 md:p-16 lg:p-24 shadow-2xl rounded-[2rem] md:rounded-[3rem] text-black font-mono border-t-[8px] md:border-t-[16px] border-red-600">
              <div className="max-w-3xl mx-auto space-y-12 md:space-y-24">
                 <div className="text-center space-y-4 md:space-y-6 mb-16 md:mb-32">
                   <h2 className="text-2xl md:text-4xl font-black uppercase tracking-[0.3em] md:tracking-[0.5em] text-zinc-900">{series.title}</h2>
                   <div className="h-0.5 w-12 md:w-20 bg-red-600 mx-auto"></div>
                   <p className="text-xs md:text-lg font-bold border-y border-zinc-100 py-4 uppercase tracking-widest leading-tight">
                     EP {currentEpisode?.number}: {currentEpisode?.title.toUpperCase()}
                   </p>
                   <div className="flex justify-center gap-6 text-[9px] md:text-[11px] font-black text-zinc-400 uppercase tracking-widest">
                      <span>{currentEpisode?.totalWordCount.toLocaleString()} PALAVRAS</span>
                      <span>{currentEpisode?.totalDuration} MIN</span>
                   </div>
                 </div>

                 {currentEpisode?.scenes.map(scene => (
                   <div key={scene.number} className="group relative">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-zinc-100 pb-4 md:pb-6 mb-8 md:mb-12 gap-4">
                        <div className="space-y-1 md:space-y-2">
                          <span className="text-[9px] font-black text-red-600 uppercase tracking-widest block">CENA {scene.number}</span>
                          <h3 className="text-lg md:text-2xl font-black uppercase tracking-tight text-zinc-800">{scene.title}</h3>
                        </div>
                        <div className="flex items-center gap-2 w-full md:w-auto">
                           <span className="flex-1 md:flex-none text-[8px] md:text-[10px] bg-zinc-900 text-white px-4 py-2 rounded-lg font-black tracking-widest text-center">
                             {scene.wordCount.toLocaleString()} W
                           </span>
                           <button onClick={() => handleStartEdit(scene)} className="text-[8px] md:text-[10px] bg-red-50 text-red-600 px-4 py-2 rounded-lg font-black hover:bg-red-600 hover:text-white transition-all">
                             EDITAR
                           </button>
                        </div>
                      </div>

                      {editingSceneId === scene.number ? (
                        <div className="space-y-4 animate-in fade-in duration-300">
                          <textarea 
                            className="w-full border-2 border-red-500 p-4 md:p-10 text-xs md:text-base leading-relaxed min-h-[400px] md:min-h-[700px] outline-none shadow-xl font-mono" 
                            value={editContent} 
                            onChange={(e) => setEditContent(e.target.value)} 
                          />
                          <div className="flex gap-2">
                             <button onClick={() => handleSaveEdit(scene.number)} className="flex-1 bg-green-600 text-white py-4 text-[9px] font-black uppercase tracking-widest rounded-xl shadow-lg hover:bg-green-500">Salvar</button>
                             <button onClick={() => setEditingSceneId(null)} className="flex-1 bg-zinc-100 text-zinc-500 py-4 text-[9px] font-black uppercase tracking-widest rounded-xl hover:bg-zinc-200">Cancelar</button>
                          </div>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap leading-[1.8] md:leading-[2] text-sm md:text-[17px] text-zinc-800 text-justify font-medium px-2 md:px-6">
                          {scene.content}
                        </div>
                      )}
                      <div className="text-[8px] text-zinc-200 italic pt-12 uppercase tracking-[0.5em] text-center opacity-40">Taurus Scriptum</div>
                   </div>
                 ))}
                 <div className="text-center pt-20 border-t border-zinc-100 text-base md:text-2xl font-black tracking-[1em] opacity-10 uppercase select-none pb-20">Fim do Ato.</div>
              </div>
           </div>
        </div>
      )}

      {activeTab === 'bible' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-10 animate-in fade-in slide-in-from-top-4 duration-700">
           <div className="bg-zinc-900 p-6 md:p-12 rounded-[2.5rem] border border-zinc-800 shadow-xl">
              <h2 className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-6">Sinopse</h2>
              <p className="text-zinc-400 italic text-base md:text-xl leading-relaxed border-l-4 border-zinc-700 pl-6">"{series.synopsis}"</p>
           </div>
           <div className="bg-zinc-900 p-6 md:p-12 rounded-[2.5rem] border border-zinc-800 shadow-xl">
              <h2 className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-6">Universo</h2>
              <p className="text-zinc-400 leading-relaxed text-sm md:text-lg whitespace-pre-wrap">{series.worldBuilding}</p>
           </div>
        </div>
      )}

      {activeTab === 'map' && (
        <div className="space-y-10 animate-in slide-in-from-bottom duration-500">
           {/* Visual Map Header */}
           <div className="relative bg-zinc-900 rounded-[3rem] border border-zinc-800 overflow-hidden min-h-[300px] flex items-center justify-center shadow-2xl group">
              {/* Grid Overlay */}
              <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'linear-gradient(to right, #dc2626 1px, transparent 1px), linear-gradient(to bottom, #dc2626 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80"></div>
              
              {/* Center Radar Effect */}
              <div className="absolute w-48 h-48 md:w-64 md:h-64 border-2 border-red-500/20 rounded-full animate-ping"></div>
              <div className="absolute w-32 h-32 md:w-48 md:h-48 border border-red-500/10 rounded-full"></div>
              
              <div className="relative z-10 text-center p-8 max-w-2xl">
                <span className="text-[10px] font-black text-red-500 uppercase tracking-[0.5em] block mb-4">Mapeamento Geográfico Industrial</span>
                <h2 className="text-3xl md:text-6xl font-black text-white uppercase tracking-tighter mb-6">{series.title}</h2>
                <div className="flex items-center justify-center gap-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                    <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">SINAL ATIVO</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">{series.worldMap.keyLocations.length} PONTOS DE INTERESSE</span>
                  </div>
                </div>
              </div>
           </div>

           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Geography & Visual Vibe */}
              <div className="lg:col-span-1 space-y-6">
                <div className="bg-zinc-900 p-8 rounded-[2.5rem] border border-zinc-800 shadow-xl">
                   <h3 className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-6">Ambiente Geral</h3>
                   <p className="text-zinc-400 text-lg leading-relaxed italic border-l-4 border-red-600 pl-6">
                      "{series.worldMap.geography}"
                   </p>
                </div>
                
                {series.worldMap.visualDescription && (
                  <div className="bg-zinc-900 p-8 rounded-[2.5rem] border border-zinc-800 shadow-xl">
                    <h3 className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-6">Estética Visual</h3>
                    <p className="text-zinc-500 text-sm leading-relaxed">
                      {series.worldMap.visualDescription}
                    </p>
                  </div>
                )}
              </div>

              {/* Interactive Grid of Locations */}
              <div className="lg:col-span-2">
                <div className="bg-zinc-900 p-8 md:p-12 rounded-[2.5rem] border border-zinc-800 shadow-2xl">
                  <div className="flex justify-between items-center mb-10">
                    <h3 className="text-[9px] font-black text-red-500 uppercase tracking-widest">Locais de Interesse</h3>
                    <span className="bg-zinc-800 text-[8px] font-black text-zinc-500 px-4 py-2 rounded-full uppercase tracking-widest">Explore o Ecossistema</span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {series.worldMap.keyLocations.map((loc, idx) => (
                      <button 
                        key={idx} 
                        onClick={() => setSelectedLocation(loc)}
                        className="group relative bg-black border border-zinc-800 p-6 rounded-2xl text-left hover:border-red-600 transition-all duration-300 active:scale-[0.98] overflow-hidden"
                      >
                        {/* Interactive Background Effect */}
                        <div className="absolute inset-0 bg-red-600/0 group-hover:bg-red-600/5 transition-all"></div>
                        <div className="absolute top-0 right-0 w-24 h-24 bg-red-600/5 rounded-full blur-3xl -mr-12 -mt-12 group-hover:scale-150 transition-all"></div>

                        <div className="relative z-10">
                          <div className="flex justify-between items-start mb-4">
                            <span className="bg-red-600 text-[8px] font-black text-white px-3 py-1 rounded-full uppercase tracking-widest">LOC {idx + 1}</span>
                            <i className="fas fa-expand-alt text-zinc-800 group-hover:text-red-500 text-xs transition-colors"></i>
                          </div>
                          <h4 className="text-xl font-black text-white uppercase tracking-tight mb-2 group-hover:text-red-500 transition-colors">{loc.name}</h4>
                          <p className="text-zinc-500 text-xs line-clamp-2 leading-tight group-hover:text-zinc-400 transition-colors">
                            {loc.description}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
