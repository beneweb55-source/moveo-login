"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Search, Menu, X, PlayCircle, Star, Loader2, Globe, User, LogOut, Settings, Heart, Eye, Bookmark, Shield, ArrowLeft, Home, Film, Tv, Sparkles, Languages, Info, Calendar } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { Logo } from "@/components/Logo";
import { useLanguage } from "@/context/LanguageContext";
import { buildSearchPath } from "@/lib/searchPath";
import { removeEntriesOwnedBy, __resetServerSyncLatch } from "@/utils/historyManager";
import { ownerForUserId, setCurrentOwner } from "@/lib/historyOwnership";

const Header = () => {
  const [show, setShow] = useState("top");
  const [lastScrollY, setLastScrollY] = useState(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [aiReasoning, setAiReasoning] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState({ watchlist: 0, favorites: 0, watched: 0 });
  
  
  const router = useRouter();
  const pathname = usePathname();
  const searchRef = useRef<HTMLDivElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileSearchTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuDialogRef = useRef<HTMLDivElement>(null);
  const mobileSearchDialogRef = useRef<HTMLDivElement>(null);
  const { language, t, toggleLanguage } = useLanguage();

  const [showMobileSearch, setShowMobileSearch] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/profile/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          fetchStats();
        } else if (res.status === 403) {
          const data = await res.json();
          if (data.banned) {
            await fetch('/api/auth/logout', { method: 'POST' });
            setUser(null);
            router.push(`/banned?reason=${encodeURIComponent(data.ban_reason || 'Violation des règles')}`);
          }
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchUser();
  }, [pathname, router]);

  useEffect(() => {
    const handleListUpdated = () => {
      if (user) fetchStats();
    };
    const handleProfileUpdated = () => {
      const fetchUser = async () => {
        try {
          const res = await fetch('/api/auth/me');
          if (res.ok) {
            const data = await res.json();
            setUser(data.user);
          }
        } catch (err) {
          console.error(err);
        }
      };
      fetchUser();
    };
    window.addEventListener('list-updated', handleListUpdated);
    window.addEventListener('profile-updated', handleProfileUpdated);
    return () => {
      window.removeEventListener('list-updated', handleListUpdated);
      window.removeEventListener('profile-updated', handleProfileUpdated);
    };
  }, [user]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setShowSearchDropdown(false);
    setShowUserDropdown(false);
    setQuery("");
  }, [pathname]);

  useEffect(() => {
    const controlNavbar = () => {
      if (window.scrollY > 100) {
        if (window.scrollY > lastScrollY && !showSearchDropdown && !showUserDropdown) {
          setShow("hide");
        } else {
          setShow("show");
        }
      } else {
        setShow("top");
      }
      setLastScrollY(window.scrollY);
    };

    window.addEventListener("scroll", controlNavbar);
    return () => window.removeEventListener("scroll", controlNavbar);
  }, [lastScrollY, showSearchDropdown, showUserDropdown]);

  // Mobile overlays behave as modal dialogs for keyboard and assistive-tech users.
  useEffect(() => {
    const dialog = isMobileMenuOpen ? mobileMenuDialogRef.current : showMobileSearch ? mobileSearchDialogRef.current : null;
    const menuTrigger = mobileMenuTriggerRef.current;
    const searchTrigger = mobileSearchTriggerRef.current;
    if (!dialog) return;

    const getFocusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter((element) => element.getAttribute("aria-hidden") !== "true");
    getFocusable()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (isMobileMenuOpen) setIsMobileMenuOpen(false);
        else setShowMobileSearch(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (isMobileMenuOpen) menuTrigger?.focus();
      if (showMobileSearch) searchTrigger?.focus();
    };
  }, [isMobileMenuOpen, showMobileSearch]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
      // Close user dropdown if clicked outside
      const userDropdownEl = document.getElementById('user-dropdown-container');
      if (userDropdownEl && !userDropdownEl.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live search
  useEffect(() => {
    const fetchResults = async () => {
      if (!query.trim()) {
        setResults([]);
        setShowSearchDropdown(false);
        return;
      }

      setLoading(true);
      setSearchFailed(false);
      setShowSearchDropdown(true);
      try {
        const langParam = language === 'fr' ? 'fr-FR' : 'en-US';
        
        // Detection Layer: > 2 words OR specific keywords = Intent (AI Search), else Title (TMDB Proxy)
        const words = query.trim().split(/\s+/).length;
        const keywords = ["dans", "in", "about", "sur", "with", "avec", "film", "movie", "serie", "show", "triste", "sad", "funny", "drôle", "peur", "scary", "love", "amour", "space", "espace", "action", "aventure", "adventure", "comedy", "comédie", "drama", "drame", "fantasy", "fantastique", "horror", "horreur", "sci-fi", "science-fiction", "thriller", "western", "war", "guerre", "crime", "music", "musique", "mystery", "mystère", "romance", "romantique", "documentary", "documentaire", "family", "famille", "history", "histoire", "animation", "top", "best", "meilleur", "pire", "worst", "like", "comme", "style", "genre", "vibe", "mood", "ambiance"];
        
        const hasKeyword = keywords.some(k => query.toLowerCase().includes(k));
        const isSemantic = words >= 3 || hasKeyword;
        
        const endpoint = isSemantic ? '/api/ai-search' : '/api/tmdb-proxy';

        const res = await fetch(`${endpoint}?q=${encodeURIComponent(query)}&language=${langParam}`);
        const data = await res.json();

        if (data.ai_reasoning) {
          setAiReasoning(data.ai_reasoning);
        } else {
          setAiReasoning("");
        }

        const filteredResults = (data.results || [])
          .filter((item: any) => {
            if (item.media_type === 'person') {
              return !!item.profile_path;
            }
            // Filter out items without poster
            if (!item.poster_path) return false;
            // Filter out items without release date
            const date = item.release_date || item.first_air_date;
            if (!date) return false;
            return true;
          })
          // Remove duplicates based on ID
          .filter((item: any, index: number, self: any[]) =>
            index === self.findIndex((t: any) => (
              t.id === item.id
            ))
          );
        setResults(filteredResults.slice(0, 5)); // Show top 5 results
      } catch (err) {
        setResults([]);
        setSearchFailed(true);
        console.error("Unable to load search suggestions:", err);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchResults, 300);
    return () => clearTimeout(debounceTimer);
  }, [query, language]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      // Path construction lives in lib/searchPath.ts, with the measurements
      // that justify encoding it — an unencoded `/` in a title made this route
      // 404 instead of searching.
      router.push(buildSearchPath(query));
      setShowSearchDropdown(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      // The records of the account that just left are removed from this
      // machine — the local half of the rule that one account must never see
      // another's history (§23). It is a SCOPED removal and no longer the blind
      // `clearWatchHistory()` it used to be, and §5 is the reason: an
      // unconditional wipe also deletes the current GUEST's own entries, and a
      // guest has no server copy to read them back from, so that history is
      // destroyed rather than scoped. `removeEntriesOwnedBy` removes exactly
      // `user:<this account>` from both stores and leaves the device's guest
      // entries and any other account's entries alone. What protects the next
      // viewer from THOSE is the display rule (`isVisibleTo`), which never
      // paints an account-stamped entry for a viewer who is not that account.
      //
      // This also announces the change, so a Continue Watching list already
      // rendered updates instead of waiting for a manual reload.
      //
      // The id is resolved HERE, before `setCurrentOwner(null)` below, because
      // that call is precisely what destroys the answer this needs: after it,
      // `currentWriteOwner()` would fall back to the device's guest key and this
      // removal would match nothing at all. `ownerForUserId` and not the raw id
      // for the same reason the display path uses it — an id that cannot be read
      // back as a key would silently remove nothing, and its round trip refuses
      // that id instead of pretending to have acted.
      removeEntriesOwnedBy(ownerForUserId(user?.id));
      // The session is over, so the "we already learned this visitor is a
      // guest" latch no longer describes it. Leaving it set would make the next
      // sign-in on this tab silently skip its guest → account merge (§9).
      __resetServerSyncLatch();
      // And the OWNER goes with it, for the same reason and with a sharper
      // consequence. Whoever browses anonymously next on this machine is a
      // guest, but the in-memory owner still names the account that just left —
      // so their entry would be stamped `user:<the departed account>`, and a
      // later viewer signing in on this browser would have it WITHHELD as
      // somebody else's. The stamp has to fall toward guest the moment the
      // session stops being proven; see lib/historyOwnership.ts.
      setCurrentOwner(null);
      setUser(null);
      router.refresh();
    } catch (err) {
      console.error(err);
    }
  };

  const navigationHandler = (type: string) => {
    if (type === "movie") {
      router.push("/films");
    } else {
      router.push("/series");
    }
  };

  const [placeholder, setPlaceholder] = useState(t.nav.searchPlaceholder);

  return (
    <>
      <header
        className={`moveo-header fixed top-0 w-full h-16 xl:h-20 z-50 transition-all duration-300 ease-in-out ${
        show === "top"
          ? "bg-gradient-to-b from-black/80 to-transparent backdrop-blur-sm"
          : show === "show"
          ? "bg-black/90 backdrop-blur-md shadow-lg border-b border-white/5"
          : "-translate-y-full"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 h-full flex items-center justify-between gap-4">
        {/* Left Section: Mobile Menu Toggle & Logo */}
        <div className="flex items-center gap-4">
          {/* Hamburger Menu (Mobile/Tablet) */}
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            aria-expanded={isMobileMenuOpen}
            className="xl:hidden p-1.5 -ml-1.5 text-white/80 hover:text-white transition-colors"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label={language === 'fr' ? 'Ouvrir le menu' : 'Open menu'}
          >
            <Menu className="w-6 h-6" />
          </button>

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 cursor-pointer flex-shrink-0 hover:scale-105 transition-transform duration-300">
            <Logo />
          </Link>
        </div>

        {/* Desktop Navigation — rendered as real links. These were <li onClick>
            elements, which are not focusable, expose no role and carry no href:
            the site's only category navigation was unreachable by keyboard and
            invisible to a screen-reader's link list. `hidden xl:flex` moved from
            the <ul> to the <nav> so this occupies the same slot in the header
            row as before and the layout is unchanged. */}
        <nav aria-label={language === "fr" ? "Navigation principale" : "Main navigation"} className="hidden xl:flex">
          <ul className="flex items-center gap-6 font-medium text-sm text-white/80">
            <li><Link href="/" aria-current={pathname === "/" ? "page" : undefined} className="hover:text-white transition-colors">{t.nav.home}</Link></li>
            <li><Link href="/films" aria-current={pathname === "/films" ? "page" : undefined} className="hover:text-white transition-colors">{t.nav.movies}</Link></li>
            <li><Link href="/series" aria-current={pathname === "/series" ? "page" : undefined} className="hover:text-white transition-colors">{t.nav.tvShows}</Link></li>
            <li><Link href="/animes" aria-current={pathname === "/animes" ? "page" : undefined} className="hover:text-white transition-colors">{t.nav.animes}</Link></li>
            <li><Link href="/kdrama" aria-current={pathname === "/kdrama" ? "page" : undefined} className="hover:text-white transition-colors">{t.nav.kdramas}</Link></li>
            <li><Link href="/turkiye" aria-current={pathname === "/turkiye" ? "page" : undefined} className="hover:text-white transition-colors">Turquie</Link></li>
            {user && (
              <li><Link href="/my-list" aria-current={pathname === "/my-list" ? "page" : undefined} className="hover:text-white transition-colors">{t.nav.myList}</Link></li>
            )}
          </ul>
        </nav>

        {/* Center/Right Section: Search */}
        <div className="flex-1 flex justify-end xl:justify-center max-w-2xl transition-all duration-500 ease-in-out relative" ref={searchRef}>
          {/* Mobile Search Icon */}
          <button
            ref={mobileSearchTriggerRef}
            type="button"
            aria-expanded={showMobileSearch}
            className="xl:hidden p-2 text-white/80 hover:text-white transition-colors"
            onClick={() => setShowMobileSearch(true)}
            aria-label={language === 'fr' ? 'Rechercher' : 'Search'}
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Desktop Search Bar */}
          <form role="search" aria-label={language === "fr" ? "Recherche" : "Search"} onSubmit={handleSearchSubmit} className="hidden xl:block relative group w-full">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-white/50 group-focus-within:text-white transition-colors" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => query.trim() && setShowSearchDropdown(true)}
              aria-label={t.nav.searchPlaceholder}
              placeholder={t.nav.searchPlaceholder}
              className="w-full bg-white/10 border border-white/10 rounded-full py-2.5 pl-12 pr-10 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-white/30 focus:bg-black/80 transition-all duration-300"
            />
            <div className="absolute inset-y-0 right-0 pr-2 flex items-center gap-1">
              {query && (
                <button 
                  type="button" 
                  onClick={() => setQuery("")}
                  aria-label={language === 'fr' ? 'Effacer la recherche' : 'Clear search'}
                  className="p-2 text-white/50 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>

          {/* Desktop Search Dropdown */}
          <AnimatePresence>
            {showSearchDropdown && (
              <motion.div
                key="search-dropdown"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="hidden xl:block absolute top-full left-0 right-0 mt-2 bg-black border border-white/10 rounded-xl shadow-2xl overflow-hidden z-[120] max-h-[70vh] overflow-y-auto"
              >
                {/* ... (Search Results Content) ... */}
                {loading ? (
                  <div className="flex flex-col items-center justify-center p-8 gap-3">
                    <Loader2 className="w-6 h-6 text-[#E50914] animate-spin" />
                    {query.split(' ').length >= 3 || ["triste", "peur", "rire", "joyeux", "sombre", "calme", "amour", "action", "film", "serie", "space", "espace"].some(k => query.toLowerCase().includes(k)) ? (
                      <span className="text-xs text-white/50 animate-pulse">
                        Analyse de votre mood...
                      </span>
                    ) : null}
                  </div>
                ) : results.length > 0 ? (
                  <div className="flex flex-col">
                    {aiReasoning && (
                      <div className="px-4 py-2 bg-white/5 border-b border-white/5 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-[#E50914] animate-pulse" />
                        <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                          AI: {aiReasoning}
                        </span>
                      </div>
                    )}
                    {results.map((item) => {
                      const isPerson = item.media_type === "person";
                      const isMovie = item.media_type === "movie" || (!item.media_type && !isPerson);
                      const title = item.title || item.name;
                      const date = item.release_date || item.first_air_date;
                      const year = date ? new Date(date).getFullYear() : (isPerson ? item.known_for_department : null);
                      const rating = item.vote_average ? item.vote_average.toFixed(1) : "NR";
const posterUrl = isPerson
                      ? (item.profile_path ? `https://image.tmdb.org/t/p/w92${item.profile_path}` : "")
                      : (item.poster_path ? `https://image.tmdb.org/t/p/w92${item.poster_path}` : "");

                      return (
                        <div 
                          key={item.id}
                          onClick={() => {
                            router.push(`/${isPerson ? "person" : isMovie ? "movie" : "tv"}/${item.id}`);
                            setShowSearchDropdown(false);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); router.push(`/${isPerson ? "person" : isMovie ? "movie" : "tv"}/${item.id}`); setShowSearchDropdown(false); } }}
                          className="flex items-center gap-4 p-3 hover:bg-white/5 focus-visible:bg-white/10 focus-visible:outline-none cursor-pointer transition-colors border-b border-white/5 last:border-0"
                        >
                          <div className={`relative flex-shrink-0 bg-[#2a2a2a] overflow-hidden ${isPerson ? 'w-12 h-12 rounded-full' : 'w-12 h-16 rounded'}`}>
                            {posterUrl ? <Image src={posterUrl} alt={title} fill className="object-cover" sizes="48px" referrerPolicy="no-referrer" /> : <Film className="m-auto h-5 w-5 text-white/30" aria-hidden="true" />}
                          </div>
                          <div className="flex flex-col flex-1 min-w-0">
                            <h4 className="text-white font-medium text-sm truncate">{title}</h4>
                            <div className="flex items-center gap-2 text-xs text-white/50 mt-1">
                              {year && <span>{year}</span>}
                              {!isPerson && (
                                <>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <Star className="w-3 h-3 text-yellow-500 fill-current" />
                                    {rating}
                                  </span>
                                </>
                              )}
                              <span>•</span>
                              <span className="uppercase text-[10px] tracking-wider border border-white/20 px-1 rounded whitespace-nowrap">
                                {isPerson ? (language === 'fr' ? 'Personne' : 'Person') : (isMovie ? t.nav.movies : t.nav.tvShows)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div 
                      onClick={handleSearchSubmit}
                      className="p-3 text-center text-sm text-white/70 hover:text-white hover:bg-white/5 cursor-pointer transition-colors truncate"
                    >
                      {t.nav.searchResults} &quot;{query}&quot;
                    </div>
                  </div>
                ) : searchFailed ? (
                  <div className="p-6 text-center text-amber-100/80 text-sm" role="status" aria-live="polite">
                    {language === "fr" ? "Les suggestions ne sont pas disponibles. Appuie sur Entrée pour ouvrir la recherche et réessayer." : "Suggestions are unavailable. Press Enter to open search and try again."}
                  </div>
                ) : (
                  <div className="p-6 text-center text-white/50 text-sm">
                    {t.nav.noResults} &quot;{query}&quot;
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Section: User/Auth & Language (Desktop only) */}
        <div className="hidden xl:flex items-center gap-4">
          {user ? (
            <div className="flex items-center relative" id="user-dropdown-container">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-2 hover:bg-white/5 p-1.5 rounded-full transition-colors"
              >
                {user.avatar_url ? (
                  <div className="w-8 h-8 rounded-full overflow-hidden relative shadow-lg border border-white/10">
                    <Image src={user.avatar_url} alt={user.name} fill className="object-cover" referrerPolicy="no-referrer" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#E50914] to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-lg">
                    {user.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                )}
                <span className="text-sm font-medium text-white/90 mr-1">
                  {user.name}
                </span>
              </button>

              {/* Desktop User Dropdown */}
              <AnimatePresence>
                {showUserDropdown && (
                  <motion.div
                    key="user-dropdown"
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full right-0 mt-2 w-56 bg-black border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 py-2"
                  >
                    <div className="px-4 py-3 border-b border-white/10 mb-2">
                      <p className="text-sm text-white font-medium">{user.name}</p>
                      <p className="text-xs text-white/50 truncate">{user.email}</p>
                    </div>
                    
                    <div className="flex flex-col">
                      <Link href="/profile" className="flex items-center gap-3 px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 transition-colors">
                        <User className="w-4 h-4" />
                        {t.nav.profile}
                      </Link>
                      {user.permissions?.includes('access_admin_panel') && (
                        <Link href="/admin" className="flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                          <Shield className="w-4 h-4" />
                          Panel Admin
                        </Link>
                      )}
                    </div>
                    
                    <div className="mt-2 pt-2 border-t border-white/10">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#E50914] hover:bg-[#E50914]/10 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        {t.nav.logout}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-4 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-sm font-medium"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/register"
                className="px-4 py-1.5 rounded-full bg-[#E50914] hover:bg-[#E50914]/90 transition-colors text-sm font-medium text-white"
              >
                {t.nav.signUp}
              </Link>
            </div>
          )}

          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-sm font-medium cursor-pointer"
          >
            <Globe className="w-4 h-4 text-white/70" />
            <span className="uppercase">{language}</span>
          </button>
        </div>
      </div>
    </header>

    {/* Mobile Search Overlay */}
    <AnimatePresence>
      {showMobileSearch && (
        <motion.div
          ref={mobileSearchDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={language === "fr" ? "Recherche" : "Search"}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="xl:hidden fixed inset-0 bg-black z-[100] flex flex-col"
        >
            <div className="flex items-center gap-3 p-4 border-b border-white/10">
              <button
                type="button"
                aria-label={language === "fr" ? "Fermer la recherche" : "Close search"}
                onClick={() => { setShowMobileSearch(false); setQuery(""); }}
                className="p-2 text-white/70 hover:text-white"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <form role="search" aria-label={language === "fr" ? "Recherche" : "Search"} onSubmit={(e) => { handleSearchSubmit(e); setShowMobileSearch(false); }} className="flex-1 relative">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label={t.nav.searchPlaceholder}
                  placeholder={t.nav.searchPlaceholder}
                  autoFocus
                  className="w-full bg-transparent text-white placeholder:text-white/50 focus:outline-none text-lg"
                />
                {query && (
                  <button 
                    type="button" 
                    onClick={() => setQuery("")}
                    className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-white/50 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </form>
            </div>
            
            {/* Mobile Search Results */}
            <div className="flex-1 overflow-y-auto p-4">
              {loading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="w-8 h-8 text-[#E50914] animate-spin" />
                </div>
              ) : results.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {results.map((item) => {
                    const isPerson = item.media_type === "person";
                    const isMovie = item.media_type === "movie" || (!item.media_type && !isPerson);
                    const title = item.title || item.name;
                    const date = item.release_date || item.first_air_date;
                    const year = date ? new Date(date).getFullYear() : null;
                    const posterUrl = isPerson
                      ? (item.profile_path ? `https://image.tmdb.org/t/p/w92${item.profile_path}` : "")
                      : (item.poster_path ? `https://image.tmdb.org/t/p/w92${item.poster_path}` : "");

                    return (
                      <div 
                        key={item.id}
                        onClick={() => {
                          router.push(`/${isPerson ? "person" : isMovie ? "movie" : "tv"}/${item.id}`);
                          setShowMobileSearch(false);
                          setQuery("");
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); router.push(`/${isPerson ? "person" : isMovie ? "movie" : "tv"}/${item.id}`); setShowMobileSearch(false); setQuery(""); } }}
                        className="flex items-center gap-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--moveo-accent)]"
                      >
                        <div className={`relative flex flex-shrink-0 items-center justify-center bg-[#2a2a2a] overflow-hidden ${isPerson ? 'w-12 h-12 rounded-full' : 'w-12 h-16 rounded'}`}>
                          {posterUrl ? <Image src={posterUrl} alt={title} fill className="object-cover" sizes="48px" referrerPolicy="no-referrer" /> : <Film className="m-auto h-5 w-5 text-white/30" aria-hidden="true" />}
                        </div>
                        <div className="flex flex-col">
                          <h4 className="text-white font-medium">{title}</h4>
                          <span className="text-sm text-white/50">{year ? `${year} • ` : ""}{isPerson ? 'Person' : (isMovie ? 'Movie' : 'TV')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : query && searchFailed ? (
                <div className="text-center text-amber-100/80 mt-8" role="status" aria-live="polite">
                  {language === "fr" ? "Les suggestions ne sont pas disponibles. Valide la recherche pour réessayer." : "Suggestions are unavailable. Submit the search to try again."}
                </div>
              ) : query ? (
                <div className="text-center text-white/50 mt-8">
                  {t.nav.noResults} &quot;{query}&quot;
                </div>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="xl:hidden fixed inset-0 bg-black/80 backdrop-blur-sm z-[100]"
            />
            
            {/* Drawer */}
            <motion.div
              ref={mobileMenuDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={language === "fr" ? "Menu de navigation" : "Navigation menu"}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.4 }}
              className="xl:hidden fixed inset-y-0 left-0 w-[80%] max-w-sm bg-black border-r border-white/10 z-[110] flex flex-col overflow-y-auto"
            >
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <Logo />
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label={language === 'fr' ? 'Fermer le menu' : 'Close menu'}
                  className="p-2 text-white/70 hover:text-white bg-white/5 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User Profile Section (Mobile) */}
              <div className="p-6 border-b border-white/10">
                {user ? (
                  <div className="flex items-center gap-4">
                    {user.avatar_url ? (
                      <div className="w-12 h-12 rounded-full overflow-hidden relative border border-white/10">
                        <Image src={user.avatar_url} alt={user.name} fill className="object-cover" referrerPolicy="no-referrer" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#E50914] to-purple-600 flex items-center justify-center text-white font-bold text-xl">
                        {user.name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="font-bold text-white text-lg">{user.name}</span>
                      <span className="text-sm text-white/50">{user.email}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-white/70 mb-2">Connectez-vous pour plus de fonctionnalités</p>
                    <div className="flex gap-3">
                      <Link
                        href="/login"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex-1 text-center py-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-sm font-medium text-white"
                      >
                        {t.nav.signIn}
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex-1 text-center py-2.5 rounded-lg bg-[#E50914] hover:bg-[#E50914]/90 transition-colors text-sm font-medium text-white shadow-lg shadow-red-500/20"
                      >
                        {t.nav.signUp}
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Navigation Links (Mobile) */}
              <div className="flex-1 py-4 flex flex-col gap-1 px-3">
                <Link href="/" aria-current={pathname === "/" ? "page" : undefined} onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-colors">
                  <Home className="w-5 h-5 text-white/50" />
                  <span className="font-medium">{t.nav.home}</span>
                </Link>
                <button type="button" aria-current={pathname === "/films" ? "page" : undefined} onClick={() => { navigationHandler("movie"); setIsMobileMenuOpen(false); }} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-colors w-full text-left">
                  <Film className="w-5 h-5 text-white/50" />
                  <span className="font-medium">{t.nav.movies}</span>
                </button>
                <button type="button" aria-current={pathname === "/series" ? "page" : undefined} onClick={() => { navigationHandler("tv"); setIsMobileMenuOpen(false); }} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-colors w-full text-left">
                  <Tv className="w-5 h-5 text-white/50" />
                  <span className="font-medium">{t.nav.tvShows}</span>
                </button>
                <Link href="/animes" aria-current={pathname === "/animes" ? "page" : undefined} onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-colors">
                  <Sparkles className="w-5 h-5 text-white/50" />
                  <span className="font-medium">{t.nav.animes}</span>
                </Link>
                <Link href="/kdrama" aria-current={pathname === "/kdrama" ? "page" : undefined} onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-colors">
                  <Globe className="w-5 h-5 text-white/50" />
                  <span className="font-medium">{t.nav.kdramas}</span>
                </Link>
                <Link href="/turkiye" aria-current={pathname === "/turkiye" ? "page" : undefined} onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-colors">
                  <Globe className="w-5 h-5 text-amber-200/70" />
                  <span className="font-medium">Turquie</span>
                </Link>
                
                {user && (
                  <>
                    <div className="h-px bg-white/10 my-2 mx-4" />
                    <Link href="/my-list" aria-current={pathname === "/my-list" ? "page" : undefined} onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-colors">
                      <Bookmark className="w-5 h-5 text-white/50" />
                      <span className="font-medium">{t.nav.myList}</span>
                    </Link>
                    <Link href="/profile" aria-current={pathname === "/profile" ? "page" : undefined} onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-colors">
                      <User className="w-5 h-5 text-white/50" />
                      <span className="font-medium">{t.nav.profile}</span>
                    </Link>
                    {user.permissions?.includes('access_admin_panel') && (
                      <Link href="/admin" aria-current={pathname === "/admin" ? "page" : undefined} onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-red-500/10 text-red-500 transition-colors">
                        <Shield className="w-5 h-5" />
                        <span className="font-medium">Panel Admin</span>
                      </Link>
                    )}
                  </>
                )}
              </div>

              {/* Footer Actions (Mobile) */}
              <div className="p-4 border-t border-white/10 flex flex-col gap-2">
                <button
                  onClick={toggleLanguage}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-center gap-3 text-white/80">
                    <Languages className="w-5 h-5" />
                    <span className="font-medium">Langue</span>
                  </div>
                  <span className="uppercase text-xs font-bold bg-white/10 px-2 py-1 rounded">{language}</span>
                </button>

                {user && (
                  <button
                    onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors font-medium mt-2"
                  >
                    <LogOut className="w-5 h-5" />
                    {t.nav.logout}
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;
