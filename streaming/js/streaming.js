const TMDB_API_KEY = "9a2954cb0084e80efa20b3729db69067";
const TMDB_API = "https://api.themoviedb.org/3";
const TMDB_IMAGE = "https://image.tmdb.org/t/p/";
const NEXUS_EMBED = "https://sparkly-bunny-a6142a.netlify.app/embed";
const WATCHLIST_KEY = "some-stuff-streaming-watchlist";
const LEGACY_WATCHLIST_KEY = "nexus-streaming-watchlist";

const resultsElement = document.getElementById("results");
const searchBar = document.getElementById("searchbar");
const searchForm = document.getElementById("searchForm");
const spotlightPlay = document.getElementById("spotlightPlay");
const spotlightSave = document.getElementById("spotlightSave");
const tvModal = document.getElementById("tvModal");
const seasonList = document.getElementById("seasonList");
const episodeList = document.getElementById("episodeList");
const playerOverlay = document.getElementById("iframeContainer");
const playerFrame = document.getElementById("fullscreenIframe");

let currentResults = [];
let currentFilter = "all";
let spotlightItem = null;
let currentTV = null;
let activeSeasonButton = null;
let searchTimer = null;
let searchRequestId = 0;
let showRequestId = 0;
let episodeRequestId = 0;
let watchlist = loadWatchlist();

function isAdultContent(item) {
  return item && (
    item.adult === true ||
    item.adult === 1 ||
    String(item.adult).toLowerCase() === "true" ||
    String(item.adult) === "1"
  );
}

function loadWatchlist() {
  try {
    const storedValue = localStorage.getItem(WATCHLIST_KEY) || localStorage.getItem(LEGACY_WATCHLIST_KEY) || "[]";
    const stored = JSON.parse(storedValue);
    return Array.isArray(stored)
      ? stored.filter(item => item && item.id && !isAdultContent(item) && (item.media_type === "movie" || item.media_type === "tv"))
      : [];
  } catch {
    return [];
  }
}

function saveWatchlist() {
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    localStorage.removeItem(LEGACY_WATCHLIST_KEY);
  } catch (error) {
    console.warn("Could not save the watchlist.", error);
  }
  updateWatchlistCount();
  renderResults();
  updateSpotlightSave();
}

function itemKey(item) {
  return item.media_type + ":" + item.id;
}

function isSaved(item) {
  return watchlist.some(saved => itemKey(saved) === itemKey(item));
}

function updateWatchlistCount() {
  const count = document.getElementById("watchlistCount");
  count.textContent = String(watchlist.length);
}

function normalizeMedia(item) {
  if (!item || !item.id || isAdultContent(item)) return null;
  const mediaType = item.media_type || (item.first_air_date || item.name ? "tv" : "movie");
  if (mediaType !== "movie" && mediaType !== "tv") return null;
  return { ...item, media_type: mediaType };
}

function displayTitle(item) {
  return item.title || item.name || "Untitled";
}

function displayYear(item) {
  const date = item.release_date || item.first_air_date || "";
  return date.slice(0, 4) || "—";
}

function ratingValue(item) {
  const rating = Number(item.vote_average);
  return Number.isFinite(rating) && rating > 0 ? rating.toFixed(1) : "NR";
}

async function tmdb(path, params) {
  const url = new URL(TMDB_API + path);
  url.searchParams.set("api_key", TMDB_API_KEY);
  url.searchParams.set("language", "en-US");
  Object.entries(params || {}).forEach(([key, value]) => url.searchParams.set(key, value));
  const response = await fetch(url);
  if (!response.ok) throw new Error("TMDB request failed (" + response.status + ")");
  return response.json();
}

function setLoading(message) {
  resultsElement.setAttribute("aria-busy", "true");
  resultsElement.innerHTML = "";
  const state = document.createElement("div");
  state.className = "loading-state";
  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.textContent = message;
  state.append(spinner, text);
  resultsElement.appendChild(state);
}

function setEmpty(title, description) {
  resultsElement.setAttribute("aria-busy", "false");
  resultsElement.innerHTML = "";
  const state = document.createElement("div");
  state.className = "empty-state";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const copy = document.createElement("p");
  copy.textContent = description;
  state.append(heading, copy);
  resultsElement.appendChild(state);
}

function getVisibleItems() {
  if (currentFilter === "saved") {
    return watchlist.filter(item => !searchBar.value.trim() || displayTitle(item).toLowerCase().includes(searchBar.value.trim().toLowerCase()));
  }
  return currentResults.filter(item => currentFilter === "all" || item.media_type === currentFilter);
}

function renderResults() {
  if (!currentResults.length && currentFilter !== "saved") return;
  resultsElement.setAttribute("aria-busy", "false");
  resultsElement.innerHTML = "";
  const visible = getVisibleItems();
  if (!visible.length) {
    if (currentFilter === "saved") {
      setEmpty("Your watchlist is empty", "Save a movie or series and it will be waiting here when you are ready.");
    } else {
      setEmpty("No titles found", "Try another search or switch to a different category.");
    }
    return;
  }

  visible.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "result-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "Open " + displayTitle(item));
    card.style.animationDelay = Math.min(index * 24, 240) + "ms";

    const posterWrap = document.createElement("div");
    posterWrap.className = "poster-wrap";
    if (item.poster_path) {
      const image = document.createElement("img");
      image.className = "poster";
      image.src = TMDB_IMAGE + "w342" + item.poster_path;
      image.alt = displayTitle(item) + " poster";
      image.loading = "lazy";
      image.decoding = "async";
      image.onerror = () => image.remove();
      posterWrap.appendChild(image);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "poster-placeholder";
      placeholder.textContent = displayTitle(item).slice(0, 1).toUpperCase();
      posterWrap.appendChild(placeholder);
    }

    const type = document.createElement("span");
    type.className = "poster-type";
    type.textContent = item.media_type === "tv" ? "Series" : "Movie";
    posterWrap.appendChild(type);

    const saveButton = document.createElement("button");
    saveButton.className = "save-button" + (isSaved(item) ? " saved" : "");
    saveButton.type = "button";
    saveButton.setAttribute("aria-label", isSaved(item) ? "Remove from watchlist" : "Save to watchlist");
    saveButton.setAttribute("aria-pressed", String(isSaved(item)));
    saveButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-4-6 4z"></path></svg>';
    saveButton.addEventListener("click", event => {
      event.stopPropagation();
      toggleSaved(item);
    });
    posterWrap.appendChild(saveButton);

    const info = document.createElement("div");
    info.className = "card-info";
    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = displayTitle(item);
    title.title = displayTitle(item);
    const meta = document.createElement("div");
    meta.className = "card-meta";
    const year = document.createElement("span");
    year.textContent = displayYear(item);
    const rating = document.createElement("span");
    rating.className = "card-rating";
    rating.textContent = "★ " + ratingValue(item);
    meta.append(year, rating);
    info.append(title, meta);
    card.append(posterWrap, info);

    card.addEventListener("click", () => openItem(item));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openItem(item);
      }
    });
    resultsElement.appendChild(card);
  });
}

function toggleSaved(item) {
  const key = itemKey(item);
  watchlist = isSaved(item)
    ? watchlist.filter(saved => itemKey(saved) !== key)
    : [item, ...watchlist];
  saveWatchlist();
}

function updateSpotlight(item) {
  spotlightItem = item || null;
  const title = document.getElementById("spotlightTitle");
  const meta = document.getElementById("spotlightMeta");
  const summary = document.getElementById("spotlightSummary");
  const backdrop = document.getElementById("spotlightBackdrop");

  if (!item) {
    title.textContent = "Popular movies and series";
    meta.textContent = "Movies and series, all in one place";
    summary.textContent = "Browse popular movies and series, or search by title.";
    backdrop.style.backgroundImage = "";
    spotlightPlay.hidden = true;
    spotlightSave.hidden = true;
    return;
  }

  title.textContent = displayTitle(item);
  summary.textContent = item.overview || "A popular " + (item.media_type === "tv" ? "series" : "movie") + " picked for your next watch.";
  const values = [];
  values.push(item.media_type === "tv" ? "Series" : "Movie");
  if (displayYear(item) !== "—") values.push(displayYear(item));
  const score = Number(item.vote_average);
  if (score > 0) values.push("★ " + ratingValue(item));
  meta.innerHTML = "";
  values.forEach((value, index) => {
    if (index) {
      const divider = document.createElement("span");
      divider.className = "divider";
      meta.appendChild(divider);
    }
    const span = document.createElement("span");
    if (value.startsWith("★")) span.className = "rating";
    span.textContent = value;
    meta.appendChild(span);
  });
  backdrop.style.backgroundImage = item.backdrop_path
    ? 'url("' + TMDB_IMAGE + "w1280" + item.backdrop_path + '")'
    : "";
  spotlightPlay.hidden = false;
  spotlightSave.hidden = false;
  updateSpotlightSave();
}

function updateSpotlightSave() {
  if (!spotlightItem) return;
  const saved = isSaved(spotlightItem);
  spotlightSave.setAttribute("aria-pressed", String(saved));
  spotlightSave.querySelector("span").textContent = saved ? "Saved to watchlist" : "Add to watchlist";
  spotlightSave.classList.toggle("saved", saved);
}

function updateFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll(".filter-button").forEach(button => {
    const active = button.dataset.filter === filter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  document.getElementById("homeNav").classList.toggle("active", filter !== "saved");
  document.getElementById("watchlistNav").classList.toggle("active", filter === "saved");
  renderResults();
}

async function loadHomeContent() {
  setLoading("Loading popular movies and series…");
  const requestId = ++searchRequestId;
  try {
    const [moviesData, showsData] = await Promise.all([
      tmdb("/movie/popular", { page: "1" }),
      tmdb("/tv/popular", { page: "1" })
    ]);
    if (requestId !== searchRequestId) return;
    const movies = (moviesData.results || []).map(item => normalizeMedia({ ...item, media_type: "movie" })).filter(Boolean);
    const shows = (showsData.results || []).map(item => normalizeMedia({ ...item, media_type: "tv" })).filter(Boolean);
    const combined = [];
    for (let i = 0; i < Math.max(movies.length, shows.length) && combined.length < 30; i++) {
      if (movies[i]) combined.push(movies[i]);
      if (shows[i] && combined.length < 30) combined.push(shows[i]);
    }
    currentResults = combined;
    const featured = movies[0] || combined[0] || null;
    updateSpotlight(featured);
    document.getElementById("resultsHeading").textContent = "Popular right now";
    document.getElementById("resultsSubheading").textContent = "A mix of movies and series to get you started.";
    renderResults();
  } catch (error) {
    console.error(error);
    if (requestId === searchRequestId) {
      currentResults = [];
      updateSpotlight(null);
      setEmpty("Couldn't load titles", "Check your connection and reload the page to try again.");
    }
  }
}

async function searchMedia(query) {
  const cleanQuery = query.trim();
  if (cleanQuery.length < 2) return;
  const requestId = ++searchRequestId;
  setLoading("Searching movies and series…");
  document.getElementById("resultsHeading").textContent = "Search results";
  document.getElementById("resultsSubheading").textContent = "Results for “" + cleanQuery + "”.";
  updateSpotlight(null);
  try {
    const data = await tmdb("/search/multi", { query: cleanQuery, include_adult: "false", page: "1" });
    if (requestId !== searchRequestId) return;
    currentResults = (data.results || []).map(normalizeMedia).filter(Boolean);
    renderResults();
  } catch (error) {
    console.error(error);
    if (requestId === searchRequestId) setEmpty("Search is unavailable", "Please try your search again in a moment.");
  }
}

function encodeBase64Url(value) {
  const bytes = new TextEncoder().encode(String(value));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function aetherUrl(item, seasonId, episodeId) {
  const route = item.media_type === "tv"
    ? "/media/tmdb-tv-" + encodeURIComponent(item.id) + "/" + encodeURIComponent(seasonId) + "/" + encodeURIComponent(episodeId)
    : "/media/tmdb-movie-" + encodeURIComponent(item.id);
  const target = new URL(route, "https://aether.ist");
  const encodedTarget = "b64." + encodeBase64Url(target.href);
  return NEXUS_EMBED + "?restrict=" + encodeURIComponent(encodedTarget) + "&restrict_label=url&codec=nx1#" + encodedTarget;
}

function openPlayer(item, seasonNumber, episodeNumber, seasonId, episodeId) {
  const title = displayTitle(item);
  const playbackTitle = item.media_type === "tv"
    ? title + " · S" + seasonNumber + " E" + episodeNumber
    : title;
  document.getElementById("iframeTitle").textContent = playbackTitle;
  playerFrame.src = aetherUrl(item, seasonId, episodeId);
  playerOverlay.classList.add("open");
  playerOverlay.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  document.getElementById("closePlayer").focus();
}

function openItem(item) {
  if (item.media_type === "tv") {
    showTVModal(item);
  } else {
    openPlayer(item);
  }
}

function closePlayer() {
  playerFrame.src = "about:blank";
  playerOverlay.classList.remove("open");
  playerOverlay.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

async function showTVModal(item) {
  const requestId = ++showRequestId;
  currentTV = item;
  activeSeasonButton = null;
  document.getElementById("tvModalTitle").textContent = displayTitle(item);
  seasonList.innerHTML = "";
  episodeList.innerHTML = '<div class="loading-state"><span class="spinner" aria-hidden="true"></span><span>Loading seasons…</span></div>';
  tvModal.classList.add("open");
  tvModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  try {
    const data = await tmdb("/tv/" + encodeURIComponent(item.id), {});
    if (requestId !== showRequestId || !currentTV || currentTV.id !== item.id) return;
    const seasons = (data.seasons || []).filter(season => season.season_number > 0);
    const availableSeasons = seasons.length ? seasons : (data.seasons || []).filter(season => season.season_number === 0);
    seasonList.innerHTML = "";
    if (!availableSeasons.length) {
      episodeList.innerHTML = "";
      const message = document.createElement("p");
      message.className = "empty-state";
      message.textContent = "No episodes are listed for this series yet.";
      episodeList.appendChild(message);
      return;
    }
    availableSeasons.forEach((season, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "season-button" + (index === 0 ? " active" : "");
      button.textContent = season.season_number === 0 ? "Specials" : "Season " + season.season_number;
      button.addEventListener("click", () => loadEpisodes(item, season.season_number, button));
      seasonList.appendChild(button);
      if (index === 0) activeSeasonButton = button;
    });
    loadEpisodes(item, availableSeasons[0].season_number, activeSeasonButton);
  } catch (error) {
    console.error(error);
    if (requestId === showRequestId) {
      seasonList.innerHTML = "";
      episodeList.innerHTML = "";
      const message = document.createElement("p");
      message.className = "empty-state";
      message.textContent = "Couldn't load the seasons. Please close this and try again.";
      episodeList.appendChild(message);
    }
  }
}

async function loadEpisodes(item, seasonNumber, activeButton) {
  const requestId = ++episodeRequestId;
  if (activeSeasonButton) activeSeasonButton.classList.remove("active");
  activeSeasonButton = activeButton;
  if (activeSeasonButton) activeSeasonButton.classList.add("active");
  episodeList.innerHTML = '<div class="loading-state"><span class="spinner" aria-hidden="true"></span><span>Loading episodes…</span></div>';
  try {
    const data = await tmdb("/tv/" + encodeURIComponent(item.id) + "/season/" + encodeURIComponent(seasonNumber), {});
    if (requestId !== episodeRequestId || !currentTV || currentTV.id !== item.id) return;
    episodeList.innerHTML = "";
    const episodes = data.episodes || [];
    if (!episodes.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No episodes are listed for this season yet.";
      episodeList.appendChild(empty);
      return;
    }
    episodes.forEach(episode => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "episode-button";
      const number = document.createElement("span");
      number.className = "episode-number";
      number.textContent = String(episode.episode_number).padStart(2, "0");
      const details = document.createElement("span");
      const name = document.createElement("span");
      name.className = "episode-name";
      name.textContent = episode.name || "Episode " + episode.episode_number;
      const overview = document.createElement("span");
      overview.className = "episode-overview";
      const airDate = episode.air_date ? "Air date: " + episode.air_date + (episode.overview ? " · " : "") : "";
      overview.textContent = airDate + (episode.overview || "Play this episode.");
      details.append(name, overview);
      const arrow = document.createElement("span");
      arrow.className = "episode-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "›";
      button.append(number, details, arrow);
      button.addEventListener("click", () => {
        closeTVModal();
        openPlayer(item, seasonNumber, episode.episode_number, data.id, episode.id);
      });
      episodeList.appendChild(button);
    });
  } catch (error) {
    console.error(error);
    if (requestId === episodeRequestId) {
      episodeList.innerHTML = "";
      const message = document.createElement("p");
      message.className = "empty-state";
      message.textContent = "Couldn't load these episodes. Choose another season or try again.";
      episodeList.appendChild(message);
    }
  }
}

function closeTVModal() {
  ++showRequestId;
  ++episodeRequestId;
  currentTV = null;
  tvModal.classList.remove("open");
  tvModal.setAttribute("aria-hidden", "true");
  seasonList.innerHTML = "";
  episodeList.innerHTML = "";
  activeSeasonButton = null;
  document.body.style.overflow = "";
}

searchForm.addEventListener("submit", event => {
  event.preventDefault();
  clearTimeout(searchTimer);
  const query = searchBar.value.trim();
  if (query.length >= 2) {
    currentFilter = "all";
    updateFilter("all");
    searchMedia(query);
  }
});

searchBar.addEventListener("input", () => {
  clearTimeout(searchTimer);
  const query = searchBar.value.trim();
  if (!query) {
    ++searchRequestId;
    document.getElementById("resultsHeading").textContent = currentFilter === "saved" ? "Your watchlist" : "Popular right now";
    document.getElementById("resultsSubheading").textContent = currentFilter === "saved" ? "The titles you saved for later." : "A mix of movies and series to get you started.";
    if (currentFilter !== "saved") loadHomeContent();
    else renderResults();
    return;
  }
  if (currentFilter === "saved") updateFilter("all");
  if (query.length >= 2) {
    searchTimer = setTimeout(() => searchMedia(query), 350);
  }
});

document.querySelectorAll(".filter-button").forEach(button => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    updateFilter(filter);
    document.getElementById("resultsHeading").textContent = filter === "saved" ? "Your watchlist" : searchBar.value.trim() ? "Search results" : "Popular right now";
    document.getElementById("resultsSubheading").textContent = filter === "saved"
      ? "The titles you saved for later."
      : searchBar.value.trim()
        ? "Results for “" + searchBar.value.trim() + "”."
        : "A mix of movies and series to get you started.";
  });
});

document.getElementById("homeNav").addEventListener("click", () => {
  if (currentFilter === "saved") {
    searchBar.value = "";
    currentFilter = "all";
    updateFilter("all");
    document.getElementById("resultsHeading").textContent = "Popular right now";
    document.getElementById("resultsSubheading").textContent = "A mix of movies and series to get you started.";
    loadHomeContent();
  } else {
    document.getElementById("searchbar").focus();
  }
});

document.getElementById("watchlistNav").addEventListener("click", () => {
  clearTimeout(searchTimer);
  searchBar.value = "";
  ++searchRequestId;
  updateFilter("saved");
  document.getElementById("resultsHeading").textContent = "Your watchlist";
  document.getElementById("resultsSubheading").textContent = "The titles you saved for later.";
  document.getElementById("results").scrollIntoView({ behavior: "smooth", block: "start" });
});

spotlightPlay.addEventListener("click", () => {
  if (spotlightItem) openItem(spotlightItem);
});
spotlightSave.addEventListener("click", () => {
  if (spotlightItem) toggleSaved(spotlightItem);
});
document.getElementById("closeTVModal").addEventListener("click", closeTVModal);
document.getElementById("closePlayer").addEventListener("click", closePlayer);

tvModal.addEventListener("click", event => {
  if (event.target === tvModal) closeTVModal();
});
playerOverlay.addEventListener("click", event => {
  if (event.target === playerOverlay) closePlayer();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (playerOverlay.classList.contains("open")) closePlayer();
    else if (tvModal.classList.contains("open")) closeTVModal();
  }
});

updateWatchlistCount();
loadHomeContent();
