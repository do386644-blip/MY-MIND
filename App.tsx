
import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { GeneratorForm } from './components/GeneratorForm';
import { Library } from './components/Library';
import { SeriesDisplay } from './components/SeriesDisplay';
import { storageService } from './services/storageService';
import { geminiService } from './services/geminiService';
import { User, Series, GenerationParams, GenerationProgress, Scene, Episode, Season, RecoveryState } from './types';

const REST_TIME_SECONDS = 600; // 10 Minutos
const MAX_API_LOAD = 100;

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<'generator' | 'library' | 'display'>('generator');
  const [selectedSeries, setSelectedSeries] = useState<Series | null>(null);
  const [library, setLibrary] = useState<Series[]>([]);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isDeepRest, setIsDeepRest] = useState(false);
  const [restTimer, setRestTimer] = useState(0);
  const [progress, setProgress] = useState<GenerationProgress | null>(null);
  
  const [writingElapsed, setWritingElapsed] = useState(0);
  const [totalEstimatedSecs, setTotalEstimatedSecs] = useState(0);
  const [currentEpWords, setCurrentEpWords] = useState(0);
  const [currentSceneNum, setCurrentSceneNum] = useState(0);
  
  const [apiUsage, setApiUsage] = useState(0); 
  const [backupSync, setBackupSync] = useState(0); 
  const [epProgress, setEpProgress] = useState(0); 

  const [loginEmail, setLoginEmail] = useState('');
  const [userIp, setUserIp] = useState('0.0.0.0');

  const isPausedRef = useRef(false);
  const generationRef = useRef<{ 
    params?: GenerationParams, 
    bible?: any, 
    seasons?: Season[], 
    s?: number, 
    e?: number 
  }>({});

  useEffect(() => {
    const init = async () => {
      const ip = await storageService.getPublicIP();
      setUserIp(ip);
      const savedUser = storageService.getCurrentUser();
      if (savedUser) {
        setUser({ ...savedUser, ip });
        setLibrary(storageService.getAllSeries());
      }
    };
    init();
  }, []);

  useEffect(() => {
    let interval: any;
    if (isGenerating && !isPaused) {
      interval = setInterval(() => setWritingElapsed(prev => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isGenerating, isPaused]);

  useEffect(() => {
    let interval: any;
    if (isDeepRest && restTimer > 0) {
      interval = setInterval(() => {
        setRestTimer(prev => {
          if (prev <= 1) {
            setIsDeepRest(false);
            setApiUsage(0);
            resumeGeneration();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isDeepRest, restTimer]);

  const performTripleBackup = async (state: RecoveryState) => {
    setBackupSync(10);
    const userObj = storageService.getCurrentUser();
    if (!userObj) return;
    setBackupSync(33);
    const tenantKey = storageService.getTenantKey(userObj.email, userObj.ip);
    storageService.saveLocal(`recovery_${tenantKey}`, state);
    setBackupSync(66);
    await storageService.syncToCloud(state, 'recovery', userObj);
    setBackupSync(100);
    await storageService.sendEmailMirror(userObj, state);
    setTimeout(() => setBackupSync(0), 1500);
  };

  const handlePause = () => {
    isPausedRef.current = !isPausedRef.current;
    setIsPaused(isPausedRef.current);
  };

  const resumeGeneration = () => {
    const state = storageService.getRecovery();
    if (state) handleGenerate(state.params, state);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail) return;
    const newUser: User = {
      email: loginEmail,
      ip: userIp,
      id: crypto.randomUUID()
    };
    storageService.setCurrentUser(newUser);
    setUser(newUser);
    setLibrary(storageService.getAllSeries());
  };

  const handleGenerate = async (params: GenerationParams, recovery?: RecoveryState) => {
    if (!user) return;
    setIsGenerating(true);
    setIsPaused(false);
    isPausedRef.current = false;
    setIsDeepRest(false);
    
    let bible = recovery?.bible || null;
    let seasons: Season[] = recovery?.accumulatedSeasons || [];
    let startSeasonIdx = recovery?.currentSeasonIdx || 1;
    let startEpIdx = recovery?.currentEpisodeIdx || 1;

    try {
      if (!bible) {
        setApiUsage(prev => Math.min(100, prev + 10));
        setProgress({ status: 'Engatando Motor Taurus Crimson...', percentage: 1, estimatedTimeRemaining: '...' });
        bible = await geminiService.generateBible(params);
        generationRef.current = { params, bible, seasons: [], s: 1, e: 1 };
        await performTripleBackup({ params, bible, accumulatedSeasons: [], currentSeasonIdx: 1, currentEpisodeIdx: 1, timestamp: new Date().toISOString() });
      }

      for (let s = startSeasonIdx; s <= params.seasons; s++) {
        const episodes: Episode[] = (s === startSeasonIdx && recovery) ? [...recovery.accumulatedSeasons.find(sea => sea.number === s)?.episodes || []] : [];
        
        for (let e = (s === startSeasonIdx ? startEpIdx : 1); e <= params.episodes; e++) {
          const currentEpOutline = bible.episodeOutlines.find((o: any) => o.number === e) || { title: `Episódio ${e}`, summary: "..." };
          const scenes: Scene[] = [];
          let wordCount = 0;
          let sceneIdx = 1;

          while (wordCount < 25000) {
            while (isPausedRef.current) await new Promise(r => setTimeout(r, 1000));

            setApiUsage(prev => {
              const next = prev + 2; 
              if (next >= MAX_API_LOAD) throw new Error("API_EXHAUSTED");
              return next;
            });

            generationRef.current = { params, bible, seasons, s, e };
            setCurrentSceneNum(sceneIdx);
            
            const totalEps = params.seasons * params.episodes;
            const epsRem = totalEps - ((s - 1) * params.episodes + e);
            setTotalEstimatedSecs(Math.ceil((epsRem * 25000 + (25000 - wordCount)) * 0.05)); 

            const currentPerc = Math.min(99, Math.round((wordCount / 25000) * 100));
            setEpProgress(currentPerc);
            setProgress({ 
              status: `Densidade S${s}E${e} • Cena ${sceneIdx}`, 
              percentage: currentPerc,
              estimatedTimeRemaining: `Faltam ${(25000 - wordCount).toLocaleString()} palavras`
            });

            const scene = await geminiService.generateScene(
              params.title, currentEpOutline.title, sceneIdx, 
              scenes.map(sc => sc.content).join('\n'), params.language, params.allowProfanity
            );

            scenes.push(scene);
            wordCount += scene.wordCount;
            setCurrentEpWords(wordCount);
            sceneIdx++;
            
            await performTripleBackup({
              params, bible, accumulatedSeasons: seasons,
              currentSeasonIdx: s, currentEpisodeIdx: e, timestamp: new Date().toISOString()
            });

            await new Promise(r => setTimeout(r, 1000));
          }

          episodes.push({
            number: e, title: currentEpOutline.title, summary: currentEpOutline.summary,
            scenes, totalWordCount: wordCount, totalDuration: Math.ceil(wordCount / 180) 
          });

          const seaIdx = seasons.findIndex(sea => sea.number === s);
          if (seaIdx !== -1) seasons[seaIdx].episodes = episodes;
          else seasons.push({ number: s, episodes });
        }
      }

      const finalSeries: Series = {
        ...params, id: crypto.randomUUID(), synopsis: bible.synopsis, worldBuilding: bible.worldBuilding,
        worldMap: bible.worldMap, seasonsCount: params.seasons, episodesPerSeason: params.episodes, minutagem: params.duration,
        characters: bible.characters, seasons, createdAt: new Date().toISOString(), userId: user.id, userEmail: user.email, userIp: user.ip
      };
      
      await storageService.saveSeries(finalSeries);
      storageService.clearRecovery();
      setLibrary(storageService.getAllSeries());
      setSelectedSeries(finalSeries);
      setCurrentView('display');
    } catch (error: any) {
      console.warn("API Stress atingido (Crimson Mode).");
      setIsDeepRest(true);
      setRestTimer(REST_TIME_SECONDS);
      setIsGenerating(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-black overflow-x-hidden">
      <Header user={user} onLogout={() => { storageService.logout(); setUser(null); }} onNavigate={setCurrentView} currentView={currentView} />
      
      <main className="container mx-auto px-4 py-6 md:py-10">
        {isDeepRest && (
          <div className="fixed inset-0 bg-black/98 z-[200] flex items-center justify-center p-4 backdrop-blur-3xl overflow-y-auto">
             <div className="text-center space-y-8 max-w-xl w-full p-8 md:p-16 bg-zinc-900 rounded-[3rem] border border-red-600 shadow-2xl animate-in zoom-in duration-500">
               <div className="relative w-32 h-32 mx-auto">
                  <div className="absolute inset-0 border-4 border-red-900/20 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                     <i className="fas fa-fire text-2xl text-red-600 animate-pulse"></i>
                  </div>
               </div>
               <h2 className="text-4xl md:text-5xl font-black text-white uppercase tracking-tighter">Cooldown Red</h2>
               <div className="text-7xl md:text-8xl font-mono text-red-600 font-black tracking-tighter">
                 {formatTime(restTimer)}
               </div>
               <p className="text-zinc-500 text-sm md:text-lg leading-relaxed font-medium">
                 Sistema Taurus Crimson em repouso térmico. Reiniciando fluxo de tokens em 10 minutos.
               </p>
             </div>
          </div>
        )}

        {isGenerating && (
          <div className="fixed inset-0 bg-black/99 z-[100] flex items-center justify-center p-4 backdrop-blur-3xl overflow-y-auto">
             <div className="max-w-4xl w-full space-y-6 md:space-y-10 py-10">
                {/* Micro-Metrics Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                   <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 text-center">
                      <div className="text-2xl md:text-4xl font-black text-red-600 truncate">{currentEpWords.toLocaleString()}</div>
                      <div className="text-[8px] md:text-[10px] text-zinc-600 font-black uppercase tracking-widest mt-1">Palavras Ep</div>
                   </div>
                   <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 text-center">
                      <div className="text-2xl md:text-4xl font-black text-white">{currentSceneNum}</div>
                      <div className="text-[8px] md:text-[10px] text-zinc-600 font-black uppercase tracking-widest mt-1">Cena Atual</div>
                   </div>
                   <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 text-center">
                      <div className="text-2xl md:text-4xl font-black text-red-500 font-mono">{formatTime(writingElapsed)}</div>
                      <div className="text-[8px] md:text-[10px] text-zinc-600 font-black uppercase tracking-widest mt-1">Decorrido</div>
                   </div>
                   <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 text-center">
                      <div className="text-2xl md:text-4xl font-black text-red-400 font-mono">{formatTime(totalEstimatedSecs)}</div>
                      <div className="text-[8px] md:text-[10px] text-zinc-600 font-black uppercase tracking-widest mt-1">Estimativa</div>
                   </div>
                </div>

                {/* Main Progress Hub */}
                <div className="bg-zinc-900 p-6 md:p-12 rounded-[2.5rem] md:rounded-[3.5rem] border border-zinc-800 shadow-2xl space-y-8 md:space-y-12">
                   <div className="text-center space-y-2">
                      <h2 className={`text-5xl md:text-8xl font-black uppercase tracking-tighter transition-all duration-700 ${isPaused ? 'text-zinc-800 blur-xl scale-90' : 'text-white'}`}>
                        {isPaused ? 'Pausa' : 'Gerando'}
                      </h2>
                      <div className="text-red-600 font-black text-[10px] md:text-xs uppercase tracking-[0.5em] md:tracking-[1em] break-words">{progress?.status}</div>
                   </div>

                   <div className="space-y-8">
                      {/* Ep Progress */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-end">
                           <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Densidade Crimson (Meta 25K)</span>
                           <span className="text-xl md:text-2xl font-black text-white">{epProgress}%</span>
                        </div>
                        <div className="w-full bg-black h-3 md:h-5 rounded-full border border-zinc-800 p-1">
                           <div className="bg-gradient-to-r from-red-800 to-red-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(220,38,38,0.5)]" style={{ width: `${epProgress}%` }}></div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="space-y-3">
                            <div className="flex justify-between items-end">
                               <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Stress da API Red</span>
                               <span className={`text-lg font-black ${apiUsage > 80 ? 'text-red-500' : 'text-zinc-400'}`}>{apiUsage}%</span>
                            </div>
                            <div className="w-full bg-black h-2 rounded-full border border-zinc-800 overflow-hidden">
                               <div className={`h-full transition-all duration-500 ${apiUsage > 80 ? 'bg-red-600 shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'bg-red-800'}`} style={{ width: `${apiUsage}%` }}></div>
                            </div>
                         </div>

                         <div className="space-y-3">
                            <div className="flex justify-between items-end">
                               <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Triple-Sync Crimson</span>
                               <span className="text-lg font-black text-red-500">{backupSync > 0 ? `${backupSync}%` : 'ONLINE'}</span>
                            </div>
                            <div className="w-full bg-black h-2 rounded-full border border-zinc-800 overflow-hidden">
                               <div className="bg-red-600 h-full transition-all duration-300 shadow-[0_0_10px_rgba(220,38,38,0.3)]" style={{ width: `${backupSync}%` }}></div>
                            </div>
                         </div>
                      </div>
                   </div>

                   <div className="flex justify-center pt-4 md:pt-6">
                      <button 
                         onClick={handlePause}
                         className={`w-full md:w-auto px-12 md:px-20 py-6 md:py-8 rounded-[2rem] font-black uppercase tracking-widest transition-all shadow-2xl active:scale-95 border ${isPaused ? 'bg-red-700 text-white border-red-500' : 'bg-black text-red-600 border-zinc-800'}`}
                      >
                         {isPaused ? 'Retomar Ciclo Red' : 'Suspender Motor'}
                      </button>
                   </div>
                </div>
             </div>
          </div>
        )}

        {!user ? (
          <div className="min-h-[80vh] flex items-center justify-center p-2">
             <form onSubmit={handleLogin} className="bg-zinc-900 p-8 md:p-16 rounded-[3rem] md:rounded-[4.5rem] border border-zinc-800 w-full max-w-lg shadow-2xl space-y-10 md:space-y-12 animate-in fade-in zoom-in duration-1000">
               <div className="text-center space-y-4">
                 <div className="bg-red-600 w-20 h-20 md:w-28 md:h-28 rounded-[2rem] md:rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-[0_0_40px_rgba(220,38,38,0.4)] rotate-12 hover:rotate-0 transition-all cursor-pointer group">
                   <i className="fas fa-atom text-white text-4xl md:text-6xl"></i>
                 </div>
                 <h2 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter">Taurus Crimson</h2>
                 <p className="text-zinc-600 text-[10px] md:text-xs font-black tracking-widest uppercase">Nova API • Reinicialização Completa</p>
               </div>
               
               <div className="space-y-8">
                 <div className="space-y-3">
                   <label className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] ml-4">Identidade Crimson (Sync ID)</label>
                   <input 
                     type="email" placeholder="ADMIN@RED-TAURUS.COM" required
                     className="w-full bg-black border border-zinc-800 rounded-2xl md:rounded-[2rem] p-6 md:p-8 text-white outline-none focus:ring-4 focus:ring-red-600/20 transition-all text-center text-xl md:text-2xl font-black uppercase tracking-tighter"
                     value={loginEmail} onChange={e => setLoginEmail(e.target.value)}
                   />
                 </div>
                 <button type="submit" className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-6 md:py-8 rounded-2xl md:rounded-[2rem] transition-all shadow-2xl uppercase tracking-[0.2em] text-xs md:text-sm active:scale-95">
                   Inicializar Script Crimson
                 </button>
               </div>
               <div className="text-center">
                 <p className="text-[8px] text-zinc-700 uppercase font-black tracking-[0.3em]">AES-256 Crimson Encryption • {userIp}</p>
               </div>
             </form>
          </div>
        ) : (
          <div className="animate-in fade-in duration-700">
            {currentView === 'generator' && <GeneratorForm onGenerate={(p) => handleGenerate(p)} isLoading={isGenerating || isDeepRest} />}
            {currentView === 'library' && <Library seriesList={library} onSelect={setSelectedSeries} />}
            {currentView === 'display' && selectedSeries && <SeriesDisplay series={selectedSeries} onBack={() => setCurrentView('library')} />}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
