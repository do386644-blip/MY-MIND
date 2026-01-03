
import React, { useState } from 'react';
import { GenerationParams } from '../types';

interface GeneratorFormProps {
  onGenerate: (params: GenerationParams) => void;
  isLoading: boolean;
}

export const GeneratorForm: React.FC<GeneratorFormProps> = ({ onGenerate, isLoading }) => {
  const [params, setParams] = useState<GenerationParams>({
    title: '',
    seasons: 1,
    episodes: 8,
    duration: 45,
    plot: '',
    characters: '',
    genre: 'Drama',
    ageRating: '14+',
    language: 'Português',
    allowProfanity: false
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(params);
  };

  const genres = ['Drama', 'Comedy', 'Thriller', 'Sci-Fi', 'Fantasy', 'Horror', 'Documentary', 'Animation', 'Action'];
  const ratings = ['L (Livre)', '10+', '12+', '14+', '16+', '18+'];
  const languages = ['Português', 'English', 'Español', 'Français', 'Deutsch', '日本語'];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 md:space-y-10 max-w-5xl mx-auto p-6 md:p-12 bg-zinc-900 rounded-[2.5rem] border border-zinc-800 shadow-2xl">
      <div className="border-b border-zinc-800 pb-8">
        <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Nova Produção Crimson</h2>
        <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mt-1">Configure os parâmetros do motor Taurus Red</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        <div className="space-y-3">
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Título da Obra</label>
          <input
            required
            type="text"
            className="w-full bg-black border border-zinc-800 rounded-2xl p-4 md:p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none transition-all font-bold"
            placeholder="e.g. O Código de Taurus"
            value={params.title}
            onChange={e => setParams({ ...params, title: e.target.value })}
          />
        </div>

        <div className="space-y-3">
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Gênero Primário</label>
          <select
            className="w-full bg-black border border-zinc-800 rounded-2xl p-4 md:p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none transition-all font-bold appearance-none"
            value={params.genre}
            onChange={e => setParams({ ...params, genre: e.target.value })}
          >
            {genres.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
        <div className="space-y-3">
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Classificação</label>
          <select
            className="w-full bg-black border border-zinc-800 rounded-2xl p-4 md:p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none transition-all font-bold"
            value={params.ageRating}
            onChange={e => setParams({ ...params, ageRating: e.target.value })}
          >
            {ratings.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="space-y-3">
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Idioma</label>
          <select
            className="w-full bg-black border border-zinc-800 rounded-2xl p-4 md:p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none transition-all font-bold"
            value={params.language}
            onChange={e => setParams({ ...params, language: e.target.value })}
          >
            {languages.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div className="space-y-3">
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Profanidade</label>
          <button 
            type="button"
            onClick={() => setParams({ ...params, allowProfanity: !params.allowProfanity })}
            className={`w-full p-4 md:p-5 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all border ${params.allowProfanity ? 'bg-red-900/20 text-red-500 border-red-500/30' : 'bg-black text-zinc-600 border-zinc-800'}`}
          >
            {params.allowProfanity ? 'Linguajar Adulto Ativo' : 'Linguajar Neutro'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8 border-y border-zinc-800 py-10">
        <div className="space-y-3">
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Temporadas</label>
          <input
            type="number" min="1" max="20"
            className="w-full bg-black border border-zinc-800 rounded-2xl p-4 md:p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none font-black text-center text-xl"
            value={params.seasons}
            onChange={e => setParams({ ...params, seasons: parseInt(e.target.value) })}
          />
        </div>
        <div className="space-y-3">
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Episódios / T</label>
          <input
            type="number" min="1" max="30"
            className="w-full bg-black border border-zinc-800 rounded-2xl p-4 md:p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none font-black text-center text-xl"
            value={params.episodes}
            onChange={e => setParams({ ...params, episodes: parseInt(e.target.value) })}
          />
        </div>
        <div className="space-y-3 col-span-2 md:col-span-1">
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Minutagem Est.</label>
          <input
            type="number" min="5" max="120"
            className="w-full bg-black border border-zinc-800 rounded-2xl p-4 md:p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none font-black text-center text-xl"
            value={params.duration}
            onChange={e => setParams({ ...params, duration: parseInt(e.target.value) })}
          />
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Conceito Central (Plot)</label>
        <textarea
          required rows={4}
          className="w-full bg-black border border-zinc-800 rounded-2xl p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none transition-all font-medium resize-none leading-relaxed"
          placeholder="Descreva o conflito central, riscos e jornada..."
          value={params.plot}
          onChange={e => setParams({ ...params, plot: e.target.value })}
        />
      </div>

      <div className="space-y-3">
        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Elenco & Protagonistas</label>
        <textarea
          rows={3}
          className="w-full bg-black border border-zinc-800 rounded-2xl p-5 text-white focus:ring-4 focus:ring-red-500/20 outline-none transition-all font-medium resize-none leading-relaxed"
          placeholder="Nomes e descrições dos personagens principais..."
          value={params.characters}
          onChange={e => setParams({ ...params, characters: e.target.value })}
        />
      </div>

      <button
        disabled={isLoading}
        type="submit"
        className={`w-full py-6 md:py-8 rounded-3xl font-black text-base md:text-xl flex items-center justify-center gap-4 transition-all uppercase tracking-[0.2em] shadow-2xl active:scale-95 ${
          isLoading 
          ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed border border-zinc-700' 
          : 'bg-red-600 hover:bg-red-500 text-white shadow-[0_20px_40px_rgba(220,38,38,0.3)]'
        }`}
      >
        {isLoading ? (
          <>
            <i className="fas fa-sync fa-spin"></i>
            Motor em Aquecimento...
          </>
        ) : (
          <>
            <i className="fas fa-microchip"></i>
            Iniciar Geração Industrial Red
          </>
        )}
      </button>
    </form>
  );
};
