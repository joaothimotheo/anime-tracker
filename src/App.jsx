import React, { useState, useEffect } from 'react';
import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db } from './firebase';
import { Search, X, Clock, Film, Tv, AlertCircle, Loader, Download, Upload, Database, TrendingUp, Award, Calendar, LogOut } from 'lucide-react';

const App = () => {
  const [user, setUser] = useState(null);
  const [animes, setAnimes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedAnime, setSelectedAnime] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [filterType, setFilterType] = useState('all');
  const [syncStatus, setSyncStatus] = useState('synced');

  // Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setAuthLoading(false);
      if (user) {
        loadUserData(user.uid);
      } else {
        setAnimes([]);
      }
    });
    return unsubscribe;
  }, []);

  // ============================================
  // 🔐 AUTHENTICATION FUNCTIONS
  // ============================================
  const signInWithGoogle = async () => {
    try {
      setAuthLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Login error:', error);
      alert('Erro ao fazer login. Tente novamente.');
    } finally {
      setAuthLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setAnimes([]);
      setSelectedAnime(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // ============================================
  // 💾 FIRESTORE FUNCTIONS
  // ============================================
  const loadUserData = async (userId) => {
    try {
      setSyncStatus('syncing');
      const docRef = doc(db, 'users', userId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        setAnimes(data.animes || []);
      }
      
      setSyncStatus('synced');
    } catch (error) {
      console.error('Error loading data:', error);
      setSyncStatus('error');
    }
  };

  const saveToFirestore = async (animesData) => {
    if (!user) return;
    
    try {
      setSyncStatus('syncing');
      const docRef = doc(db, 'users', user.uid);
      await setDoc(docRef, {
        animes: animesData,
        lastUpdate: new Date().toISOString()
      }, { merge: true });
      
      setSyncStatus('synced');
    } catch (error) {
      console.error('Error saving data:', error);
      setSyncStatus('error');
    }
  };

  // ============================================
  // 🔍 ANIME SEARCH FUNCTIONS
  // ============================================
  const scrapeAnimeFillerList = async (animeName) => {
    try {
      setError('');
      
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4000,
          messages: [
            {
              role: "user",
              content: `Busque informações sobre o anime "${animeName}" no site AnimeFillerList (https://www.animefillerlist.com).

INSTRUÇÕES CRÍTICAS:
1. Encontre o anime exato no site
2. Extraia o NÚMERO TOTAL CORRETO de episódios
3. Pegue a lista COMPLETA de todos os episódios filler
4. Capture a URL da página do anime

Retorne APENAS este JSON:
{
  "name": "Nome Exato do Anime",
  "totalEpisodes": [número total correto],
  "fillerEpisodes": [array com números dos fillers],
  "url": "URL completa da página"
}

Se não encontrar: {"error": "Anime não encontrado no AnimeFillerList"}`
            }
          ],
          tools: [
            {
              "type": "web_search_20250305",
              "name": "web_search"
            }
          ]
        })
      });

      const data = await response.json();
      
      let responseText = '';
      if (data.content) {
        for (const block of data.content) {
          if (block.type === 'text') {
            responseText += block.text;
          }
        }
      }

      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        
        if (result.error) {
          throw new Error(result.error);
        }
        
        return result;
      } else {
        throw new Error('Não foi possível extrair dados do anime');
      }
      
    } catch (error) {
      console.error('Scraping error:', error);
      throw error;
    }
  };

  const searchAnime = async () => {
    if (!searchTerm.trim()) return;
    
    setLoading(true);
    setSearchResults([]);
    setError('');
    
    try {
      const result = await scrapeAnimeFillerList(searchTerm);
      
      setSearchResults([{
        name: result.name,
        slug: result.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        totalEpisodes: result.totalEpisodes,
        fillerEpisodes: result.fillerEpisodes || [],
        url: result.url
      }]);
      
    } catch (error) {
      console.error('Search error:', error);
      setError(`Erro ao buscar "${searchTerm}". Tente outro nome ou verifique a ortografia.`);
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // 📝 ANIME MANAGEMENT FUNCTIONS
  // ============================================
  const addAnime = async (animeData) => {
    if (animes.some(a => a.slug === animeData.slug)) {
      setError('Este anime já está na sua lista!');
      return;
    }

    const newAnime = {
      id: Date.now(),
      name: animeData.name,
      slug: animeData.slug,
      totalEpisodes: animeData.totalEpisodes,
      fillerEpisodes: animeData.fillerEpisodes,
      url: animeData.url,
      watchedEpisodes: [],
      watchedFillers: [],
      addedAt: new Date().toISOString(),
      lastWatched: null
    };

    const updatedAnimes = [...animes, newAnime];
    setAnimes(updatedAnimes);
    await saveToFirestore(updatedAnimes);
    
    setShowSearch(false);
    setSearchTerm('');
    setSearchResults([]);
    setSelectedAnime(newAnime);
  };

  const toggleEpisode = async (animeId, episodeNumber, isFiller) => {
    const updatedAnimes = animes.map(anime => {
      if (anime.id !== animeId) return anime;

      const watchedIndex = anime.watchedEpisodes.indexOf(episodeNumber);
      const updatedAnime = { ...anime };
      
      if (watchedIndex > -1) {
        updatedAnime.watchedEpisodes = anime.watchedEpisodes.filter(ep => ep !== episodeNumber);
        if (isFiller) {
          updatedAnime.watchedFillers = anime.watchedFillers.filter(ep => ep !== episodeNumber);
        }
      } else {
        updatedAnime.watchedEpisodes = [...anime.watchedEpisodes, episodeNumber].sort((a, b) => a - b);
        updatedAnime.lastWatched = new Date().toISOString();
        if (isFiller) {
          updatedAnime.watchedFillers = [...anime.watchedFillers, episodeNumber].sort((a, b) => a - b);
        }
      }

      if (selectedAnime?.id === animeId) {
        setSelectedAnime(updatedAnime);
      }

      return updatedAnime;
    });

    setAnimes(updatedAnimes);
    await saveToFirestore(updatedAnimes);
  };

  const markRangeWatched = async (animeId, startEp, endEp, skipFillers = false) => {
    const anime = animes.find(a => a.id === animeId);
    if (!anime) return;

    const updatedAnimes = animes.map(a => {
      if (a.id !== animeId) return a;

      const newWatched = [...a.watchedEpisodes];
      const newFillers = [...a.watchedFillers];

      for (let ep = startEp; ep <= endEp; ep++) {
        const isFiller = a.fillerEpisodes.includes(ep);
        
        if (skipFillers && isFiller) continue;
        
        if (!newWatched.includes(ep)) {
          newWatched.push(ep);
          if (isFiller) newFillers.push(ep);
        }
      }

      const updated = {
        ...a,
        watchedEpisodes: newWatched.sort((a, b) => a - b),
        watchedFillers: newFillers.sort((a, b) => a - b),
        lastWatched: new Date().toISOString()
      };

      if (selectedAnime?.id === animeId) {
        setSelectedAnime(updated);
      }

      return updated;
    });

    setAnimes(updatedAnimes);
    await saveToFirestore(updatedAnimes);
  };

  const deleteAnime = async (animeId) => {
    if (!window.confirm('Deseja realmente remover este anime?')) return;

    const updatedAnimes = animes.filter(a => a.id !== animeId);
    setAnimes(updatedAnimes);
    await saveToFirestore(updatedAnimes);
    
    if (selectedAnime?.id === animeId) {
      setSelectedAnime(null);
    }
  };

  // ============================================
  // 📊 STATISTICS FUNCTIONS
  // ============================================
  const calculateStats = (anime) => {
    const totalEpisodes = anime.totalEpisodes;
    const fillerCount = anime.fillerEpisodes.length;
    const cannonCount = totalEpisodes - fillerCount;
    
    const watchedCannon = anime.watchedEpisodes.filter(
      ep => !anime.fillerEpisodes.includes(ep)
    ).length;
    
    const watchedTotal = anime.watchedEpisodes.length;
    const remainingCannon = cannonCount - watchedCannon;
    const remainingTotal = totalEpisodes - watchedTotal;
    
    const hoursRemaining = Math.round((remainingCannon * 20) / 60);
    const hoursRemainingTotal = Math.round((remainingTotal * 20) / 60);
    const daysRemaining = Math.ceil(hoursRemaining / 24);

    const isCompleted = watchedCannon >= cannonCount;

    return {
      cannonCount,
      watchedCannon,
      remainingCannon,
      watchedTotal,
      remainingTotal,
      totalEpisodes,
      fillerCount,
      hoursRemaining,
      hoursRemainingTotal,
      daysRemaining,
      isCompleted,
      percentCannon: cannonCount > 0 ? Math.round((watchedCannon / cannonCount) * 100) : 0,
      percentTotal: Math.round((watchedTotal / totalEpisodes) * 100)
    };
  };

  const getFilteredAndSortedAnimes = () => {
    let filtered = [...animes];

    if (filterType === 'watching') {
      filtered = filtered.filter(a => {
        const stats = calculateStats(a);
        return !stats.isCompleted && stats.watchedCannon > 0;
      });
    } else if (filterType === 'completed') {
      filtered = filtered.filter(a => calculateStats(a).isCompleted);
    }

    if (sortBy === 'recent') {
      filtered.sort((a, b) => {
        const aDate = a.lastWatched || a.addedAt;
        const bDate = b.lastWatched || b.addedAt;
        return new Date(bDate) - new Date(aDate);
      });
    } else if (sortBy === 'progress') {
      filtered.sort((a, b) => {
        const aStats = calculateStats(a);
        const bStats = calculateStats(b);
        return bStats.percentCannon - aStats.percentCannon;
      });
    } else if (sortBy === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    return filtered;
  };

  const getGlobalStats = () => {
    const totalAnimes = animes.length;
    const completed = animes.filter(a => calculateStats(a).isCompleted).length;
    const totalEpisodesWatched = animes.reduce((sum, a) => sum + a.watchedEpisodes.length, 0);
    const totalHoursWatched = Math.round((totalEpisodesWatched * 20) / 60);
    const totalDays = Math.round(totalHoursWatched / 24);

    return { totalAnimes, completed, totalHoursWatched, totalDays };
  };

  // ============================================
  // 📤📥 IMPORT/EXPORT FUNCTIONS
  // ============================================
  const exportData = () => {
    const dataStr = JSON.stringify({
      animes,
      exportDate: new Date().toISOString(),
      version: '2.0'
    }, null, 2);
    
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `animetracker-backup-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const importData = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.animes) {
          setAnimes(data.animes);
          await saveToFirestore(data.animes);
          alert('✅ Dados importados com sucesso!');
        }
      } catch (error) {
        alert('❌ Erro ao importar dados. Verifique o arquivo.');
      }
    };
    reader.readAsText(file);
  };

  // ============================================
  // 🎨 RENDERING
  // ============================================

  // Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader className="animate-spin mx-auto mb-4 text-purple-400" size={64} />
          <p className="text-white text-xl">Carregando...</p>
        </div>
      </div>
    );
  }

  // Login Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 flex items-center justify-center p-4">
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-purple-500/5 rounded-full blur-3xl animate-pulse" 
               style={{ animationDuration: '8s' }}></div>
          <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-blue-500/5 rounded-full blur-3xl animate-pulse" 
               style={{ animationDuration: '12s', animationDelay: '2s' }}></div>
        </div>

        <div className="relative z-10 bg-slate-900/80 backdrop-blur-xl rounded-3xl p-12 border border-purple-500/30 shadow-2xl max-w-md w-full text-center">
          <div className="text-8xl mb-6">📺</div>
          <h1 className="text-5xl font-black mb-4 bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
            AnimeTrack
          </h1>
          <p className="text-slate-400 text-lg mb-8">
            Acompanhe seus animes, pule fillers e sincronize seu progresso na nuvem
          </p>

          <button
            onClick={signInWithGoogle}
            disabled={authLoading}
            className="w-full bg-white hover:bg-gray-100 text-gray-900 font-bold py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50"
          >
            {authLoading ? (
              <Loader className="animate-spin" size={24} />
            ) : (
              <>
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Entrar com Google
              </>
            )}
          </button>

          <div className="mt-8 space-y-2 text-sm text-slate-500">
            <p>✅ Dados salvos na nuvem</p>
            <p>✅ Acesse de qualquer dispositivo</p>
            <p>✅ 100% gratuito</p>
          </div>
        </div>
      </div>
    );
  }

  const globalStats = getGlobalStats();
  const filteredAnimes = getFilteredAndSortedAnimes();

  // Main App
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-purple-500/5 rounded-full blur-3xl animate-pulse" 
             style={{ animationDuration: '8s' }}></div>
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-blue-500/5 rounded-full blur-3xl animate-pulse" 
             style={{ animationDuration: '12s', animationDelay: '2s' }}></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-8 mt-8">
          <div className="flex justify-between items-center mb-6">
            <div></div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-white font-semibold">{user.displayName}</p>
                <p className="text-slate-400 text-sm">{user.email}</p>
              </div>
              <img 
                src={user.photoURL} 
                alt={user.displayName}
                className="w-12 h-12 rounded-full border-2 border-purple-500"
              />
              <button
                onClick={signOut}
                className="bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 px-4 py-2 rounded-lg transition-all flex items-center gap-2"
              >
                <LogOut size={16} />
                Sair
              </button>
            </div>
          </div>

          <h1 className="text-7xl font-black mb-4 bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent tracking-tight">
            AnimeTrack
          </h1>
          <p className="text-slate-400 text-lg font-light tracking-wide mb-6">
            Acompanhe seus animes e pule os fillers • Powered by AnimeFillerList
          </p>
          
          {/* Global Stats */}
          {animes.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 max-w-4xl mx-auto">
              <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
                <div className="text-purple-300 text-xs mb-1">Total de Animes</div>
                <div className="text-3xl font-black text-white">{globalStats.totalAnimes}</div>
              </div>
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
                <div className="text-green-300 text-xs mb-1">Completados</div>
                <div className="text-3xl font-black text-white">{globalStats.completed}</div>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                <div className="text-blue-300 text-xs mb-1">Horas Assistidas</div>
                <div className="text-3xl font-black text-white">{globalStats.totalHoursWatched}h</div>
              </div>
              <div className="bg-pink-500/10 border border-pink-500/30 rounded-xl p-4">
                <div className="text-pink-300 text-xs mb-1">Dias de Anime</div>
                <div className="text-3xl font-black text-white">{globalStats.totalDays}</div>
              </div>
            </div>
          )}
          
          {/* Sync Status */}
          <div className="flex items-center justify-center gap-4 text-sm flex-wrap">
            <div className={`flex items-center gap-2 border rounded-lg px-4 py-2 ${
              syncStatus === 'synced' ? 'bg-green-500/10 border-green-500/30' :
              syncStatus === 'syncing' ? 'bg-yellow-500/10 border-yellow-500/30' :
              'bg-red-500/10 border-red-500/30'
            }`}>
              <Database size={16} className={
                syncStatus === 'synced' ? 'text-green-400' :
                syncStatus === 'syncing' ? 'text-yellow-400' :
                'text-red-400'
              } />
              <span className={
                syncStatus === 'synced' ? 'text-green-300' :
                syncStatus === 'syncing' ? 'text-yellow-300' :
                'text-red-300'
              }>
                {syncStatus === 'synced' ? 'Sincronizado' :
                 syncStatus === 'syncing' ? 'Sincronizando...' :
                 'Erro na sincronização'}
              </span>
            </div>
            
            <button
              onClick={exportData}
              className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 rounded-lg px-4 py-2 hover:bg-blue-500/20 transition-colors"
            >
              <Download size={16} className="text-blue-400" />
              <span className="text-blue-300">Exportar</span>
            </button>
            
            <label className="flex items-center gap-2 bg-purple-500/10 border border-purple-500/30 rounded-lg px-4 py-2 hover:bg-purple-500/20 transition-colors cursor-pointer">
              <Upload size={16} className="text-purple-400" />
              <span className="text-purple-300">Importar</span>
              <input type="file" accept=".json" onChange={importData} className="hidden" />
            </label>
          </div>
        </div>

        {/* Add Anime Button */}
        {!showSearch && (
          <div className="flex justify-center mb-8">
            <button
              onClick={() => setShowSearch(true)}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 transform hover:scale-105"
            >
              <Search className="inline mr-2" size={24} />
              Adicionar Novo Anime
            </button>
          </div>
        )}

        {/* Search Box */}
        {showSearch && (
          <div className="bg-slate-900/80 backdrop-blur-xl rounded-3xl p-8 mb-8 border border-purple-500/20 shadow-2xl">
            <div className="flex gap-4 mb-4">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchAnime()}
                placeholder="Digite o nome do anime (ex: Naruto Shippuden, One Piece)..."
                className="flex-1 bg-slate-800 text-white px-6 py-4 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none text-lg"
              />
              <button
                onClick={searchAnime}
                disabled={loading}
                className="bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    Buscando...
                  </>
                ) : (
                  'Buscar'
                )}
              </button>
              <button
                onClick={() => {
                  setShowSearch(false);
                  setSearchResults([]);
                  setSearchTerm('');
                  setError('');
                }}
                className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-4 rounded-xl transition-all duration-300"
              >
                <X size={24} />
              </button>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-4 flex items-start gap-3">
                <AlertCircle className="text-red-400 flex-shrink-0 mt-1" size={20} />
                <div>
                  <p className="text-red-300 font-semibold mb-1">Erro na busca</p>
                  <p className="text-red-200 text-sm">{error}</p>
                </div>
              </div>
            )}

            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 mb-4">
              <p className="text-blue-300 text-sm">
                <strong>🔍 Como usar:</strong> Digite o nome exato como aparece no AnimeFillerList.
                Exemplos: "Naruto Shippuden", "One Piece", "Bleach".
              </p>
            </div>

            {loading && (
              <div className="text-center py-12">
                <Loader className="animate-spin mx-auto mb-4 text-purple-400" size={48} />
                <p className="text-slate-300 text-lg">Buscando no AnimeFillerList...</p>
                <p className="text-slate-400 text-sm mt-2">Pode levar alguns segundos</p>
              </div>
            )}

            {searchResults.length > 0 && !loading && (
              <div className="space-y-4">
                {searchResults.map((result, idx) => (
                  <div key={idx} className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                    <h3 className="text-2xl font-bold text-white mb-3">{result.name}</h3>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="bg-purple-500/20 rounded-lg p-3 border border-purple-500/30">
                        <div className="text-purple-300 text-xs mb-1">Total de Episódios</div>
                        <div className="text-2xl font-black text-white">{result.totalEpisodes}</div>
                      </div>
                      <div className="bg-orange-500/20 rounded-lg p-3 border border-orange-500/30">
                        <div className="text-orange-300 text-xs mb-1">Episódios Filler</div>
                        <div className="text-2xl font-black text-white">{result.fillerEpisodes.length}</div>
                      </div>
                      <div className="bg-green-500/20 rounded-lg p-3 border border-green-500/30">
                        <div className="text-green-300 text-xs mb-1">Episódios Cannon</div>
                        <div className="text-2xl font-black text-white">
                          {result.totalEpisodes - result.fillerEpisodes.length}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => addAnime(result)}
                      className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-300"
                    >
                      Adicionar à Minha Lista
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        {animes.length > 0 && !showSearch && (
          <div className="flex flex-wrap gap-4 justify-center mb-8">
            <div className="flex gap-2">
              <button
                onClick={() => setFilterType('all')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filterType === 'all' 
                    ? 'bg-purple-600 text-white' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                Todos ({animes.length})
              </button>
              <button
                onClick={() => setFilterType('watching')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filterType === 'watching' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                Assistindo
              </button>
              <button
                onClick={() => setFilterType('completed')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filterType === 'completed' 
                    ? 'bg-green-600 text-white' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                Completados ({globalStats.completed})
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setSortBy('recent')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                  sortBy === 'recent' 
                    ? 'bg-pink-600 text-white' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                <Calendar size={16} />
                Recentes
              </button>
              <button
                onClick={() => setSortBy('progress')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                  sortBy === 'progress' 
                    ? 'bg-pink-600 text-white' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                <TrendingUp size={16} />
                Progresso
              </button>
              <button
                onClick={() => setSortBy('name')}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  sortBy === 'name' 
                    ? 'bg-pink-600 text-white' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                A-Z
              </button>
            </div>
          </div>
        )}

        {/* Anime List */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {filteredAnimes.map((anime) => {
            const stats = calculateStats(anime);
            return (
              <div
                key={anime.id}
                onClick={() => setSelectedAnime(anime)}
                className="bg-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700 hover:border-purple-500/50 cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/20"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-2xl font-bold text-white">{anime.name}</h3>
                      {stats.isCompleted && (
                        <Award className="text-yellow-400 flex-shrink-0" size={24} />
                      )}
                    </div>
                    {anime.lastWatched && (
                      <p className="text-slate-500 text-xs">
                        Último episódio: {new Date(anime.lastWatched).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteAnime(anime.id);
                    }}
                    className="text-red-400 hover:text-red-300 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-xl p-4 border border-purple-500/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-purple-300 font-semibold flex items-center gap-2">
                        <Film size={16} />
                        Episódios Cannon
                      </span>
                      <span className="text-white font-bold">{stats.percentCannon}%</span>
                    </div>
                    <div className="text-3xl font-black text-white mb-2">
                      {stats.watchedCannon}/{stats.cannonCount}
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 mb-2">
                      <div
                        className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${stats.percentCannon}%` }}
                      ></div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <Clock size={14} />
                      <span>~{stats.hoursRemaining}h ({stats.daysRemaining}d) restantes</span>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-blue-600/20 to-cyan-600/20 rounded-xl p-4 border border-blue-500/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-blue-300 font-semibold flex items-center gap-2">
                        <Tv size={16} />
                        Todos os Episódios
                      </span>
                      <span className="text-white font-bold">{stats.percentTotal}%</span>
                    </div>
                    <div className="text-3xl font-black text-white mb-2">
                      {stats.watchedTotal}/{stats.totalEpisodes}
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${stats.percentTotal}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Detailed View */}
        {selectedAnime && (
          <div className="bg-slate-900/95 backdrop-blur-xl rounded-3xl p-8 border border-purple-500/30 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-4xl font-black text-white">{selectedAnime.name}</h2>
                  {calculateStats(selectedAnime).isCompleted && (
                    <div className="flex items-center gap-2 bg-yellow-500/20 border border-yellow-500/30 rounded-lg px-3 py-1">
                      <Award className="text-yellow-400" size={20} />
                      <span className="text-yellow-300 font-bold text-sm">COMPLETO</span>
                    </div>
                  )}
                </div>
                {selectedAnime.url && (
                  <a 
                    href={selectedAnime.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-purple-400 hover:text-purple-300 text-sm"
                  >
                    Ver no AnimeFillerList →
                  </a>
                )}
              </div>
              <button
                onClick={() => setSelectedAnime(null)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X size={32} />
              </button>
            </div>

            <div className="grid md:grid-cols-4 gap-4 mb-8">
              {(() => {
                const stats = calculateStats(selectedAnime);
                return (
                  <>
                    <div className="bg-purple-600/20 rounded-xl p-4 border border-purple-500/30">
                      <div className="text-purple-300 text-sm mb-1">Cannon Assistidos</div>
                      <div className="text-3xl font-black text-white">{stats.watchedCannon}</div>
                    </div>
                    <div className="bg-pink-600/20 rounded-xl p-4 border border-pink-500/30">
                      <div className="text-pink-300 text-sm mb-1">Faltam (Cannon)</div>
                      <div className="text-3xl font-black text-white">{stats.remainingCannon}</div>
                    </div>
                    <div className="bg-blue-600/20 rounded-xl p-4 border border-blue-500/30">
                      <div className="text-blue-300 text-sm mb-1">Total Assistido</div>
                      <div className="text-3xl font-black text-white">{stats.watchedTotal}</div>
                    </div>
                    <div className="bg-cyan-600/20 rounded-xl p-4 border border-cyan-500/30">
                      <div className="text-cyan-300 text-sm mb-1">Tempo Restante</div>
                      <div className="text-3xl font-black text-white">{stats.hoursRemaining}h</div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Quick Actions */}
            <div className="mb-6 flex flex-wrap gap-3">
              <button
                onClick={() => {
                  const lastWatched = Math.max(...selectedAnime.watchedEpisodes, 0);
                  const nextEp = lastWatched + 1;
                  if (nextEp <= selectedAnime.totalEpisodes) {
                    toggleEpisode(selectedAnime.id, nextEp, selectedAnime.fillerEpisodes.includes(nextEp));
                  }
                }}
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-6 py-3 rounded-lg font-semibold transition-all"
              >
                Marcar Próximo Episódio
              </button>
              <button
                onClick={() => {
                  const start = prompt('Episódio inicial:');
                  const end = prompt('Episódio final:');
                  if (start && end) {
                    const skipFillers = window.confirm('Pular fillers?');
                    markRangeWatched(selectedAnime.id, parseInt(start), parseInt(end), skipFillers);
                  }
                }}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-6 py-3 rounded-lg font-semibold transition-all"
              >
                Marcar Intervalo
              </button>
            </div>

            <div className="mb-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-white">Episódios</h3>
                <div className="text-slate-400 text-sm">
                  {selectedAnime.totalEpisodes} episódios • {selectedAnime.fillerEpisodes.length} fillers
                </div>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 xl:grid-cols-15 gap-2">
                {Array.from({ length: selectedAnime.totalEpisodes }, (_, i) => i + 1).map((episodeNum) => {
                  const isFiller = selectedAnime.fillerEpisodes.includes(episodeNum);
                  const isWatched = selectedAnime.watchedEpisodes.includes(episodeNum);

                  return (
                    <button
                      key={episodeNum}
                      onClick={() => toggleEpisode(selectedAnime.id, episodeNum, isFiller)}
                      className={`
                        aspect-square rounded-lg font-bold text-sm transition-all duration-300 hover:scale-110
                        ${isWatched && !isFiller ? 'bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-lg' : ''}
                        ${isWatched && isFiller ? 'bg-gradient-to-br from-orange-600 to-yellow-600 text-white shadow-lg' : ''}
                        ${!isWatched && isFiller ? 'bg-slate-700 text-orange-300 border border-orange-500/30' : ''}
                        ${!isWatched && !isFiller ? 'bg-slate-800 text-slate-400 border border-slate-700' : ''}
                      `}
                      title={`Episódio ${episodeNum}${isFiller ? ' (FILLER)' : ' (CANNON)'}`}
                    >
                      {episodeNum}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-4 justify-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-pink-600 rounded"></div>
                <span className="text-slate-300">Cannon Assistido</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-orange-600 to-yellow-600 rounded"></div>
                <span className="text-slate-300">Filler Assistido</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-slate-700 border border-orange-500/30 rounded"></div>
                <span className="text-slate-300">Filler Não Assistido</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-slate-800 border border-slate-700 rounded"></div>
                <span className="text-slate-300">Cannon Não Assistido</span>
              </div>
            </div>
          </div>
        )}

        {animes.length === 0 && !showSearch && (
          <div className="text-center py-20">
            <div className="text-8xl mb-6">📺</div>
            <h3 className="text-3xl font-bold text-white mb-4">Nenhum anime adicionado</h3>
            <p className="text-slate-400 text-lg">
              Clique no botão acima para adicionar seu primeiro anime!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
