// static/playlist.js
// Add or edit songs right here without touching index.html

export const PLAYLIST = [
  {
    title: "Missing Piece",
    artist: "John Michael Howell",
    sub: "i built this for you",
    src: "/missing%20piece.mp3",
    lyricsUrl: "/lyrics"
  },
  {
    title: "Fairytale",
    artist: "Alexander Rybak",
    sub: "a second song for you",
    src: "/fairytale.mp3",
    lyricsUrl: "/fairytale_lyrics"
  }
];

const LYRIC_OFFSET = 0.8;

function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export function createPlaylistModule({ onOpen } = {}) {
  const audio = document.getElementById("audio");
  const lyricsContainer = document.querySelector(".lyrics-container");
  const lyricsList = document.getElementById("lyrics-list");
  const songTitleEl = document.getElementById("song-title-el");
  const subMessageEl = document.getElementById("sub-message-el");
  const playPauseBtn = document.getElementById("play-pause-btn");
  const replayBtn = document.getElementById("replay-btn");
  const progressBar = document.getElementById("progress-bar");
  const currentTimeEl = document.getElementById("current-time");
  const totalDurationEl = document.getElementById("total-duration");
  const volumeSlider = document.getElementById("volume-slider");
  const muteBtn = document.getElementById("mute-btn");

  const playlistHeartBtn = document.getElementById("playlist-heart-btn");
  const playlistBackdrop = document.getElementById("playlist-backdrop");
  const playlistDrawer = document.getElementById("playlist-drawer");
  const closePlaylistBtn = document.getElementById("close-playlist-btn");
  const playlistItemsEl = document.getElementById("playlist-items");

  let activeTrackIndex = 0;
  let lyricsData = [];
  let currentIndex = -1;
  let lastVolume = 1;

  function openPlaylist() {
    if (typeof onOpen === "function") onOpen();
    playlistBackdrop.classList.add("open");
    playlistDrawer.classList.add("open");
  }

  function closePlaylist() {
    playlistBackdrop.classList.remove("open");
    playlistDrawer.classList.remove("open");
  }

  function renderPlaylist() {
    playlistItemsEl.innerHTML = "";
    PLAYLIST.forEach((track, idx) => {
      const item = document.createElement("button");
      item.className = "playlist-track" + (idx === activeTrackIndex ? " active" : "");
      item.innerHTML = `
        <div class="track-title">${track.title}</div>
        <div class="track-artist">${track.artist}</div>
      `;
      item.addEventListener("click", () => {
        loadTrack(idx, true);
        closePlaylist();
      });
      playlistItemsEl.appendChild(item);
    });
  }

  function playAudioSafely() {
    audio.play()
      .then(() => {
        playPauseBtn.textContent = "Pause";
      })
      .catch((err) => {
        console.error("Audio play blocked or failed:", err);
        playPauseBtn.textContent = "Play";
      });
  }

  async function loadTrack(index, autoPlay = false) {
    audio.pause();
    activeTrackIndex = index;
    const track = PLAYLIST[index];
    songTitleEl.innerHTML = `${track.title} &mdash; ${track.artist}`;
    subMessageEl.textContent = track.sub;
    audio.src = track.src;
    audio.load();
    audio.currentTime = 0;
    progressBar.value = 0;
    currentTimeEl.textContent = "0:00";
    totalDurationEl.textContent = "0:00";
    currentIndex = -1;
    playPauseBtn.textContent = "Play";

    try {
      const lyricsRes = await fetch(`${track.lyricsUrl}?t=${Date.now()}`, { cache: "no-store" });
      lyricsData = lyricsRes.ok ? await lyricsRes.json() : [];
    } catch (err) {
      console.error("Error loading lyrics:", err);
      lyricsData = [];
    }

    lyricsList.innerHTML = "";
    if (!lyricsData.length) {
      const empty = document.createElement("div");
      empty.className = "lyric-empty";
      empty.textContent = "No lyrics loaded yet for this song.";
      lyricsList.appendChild(empty);
    } else {
      lyricsData.forEach((item, i) => {
        const div = document.createElement("div");
        div.className = "lyric-line";
        div.id = `line-${i}`;
        div.textContent = item.text;
        div.addEventListener("click", () => {
          audio.currentTime = item.time;
          syncLyrics();
        });
        lyricsList.appendChild(div);
      });
    }

    lyricsList.style.transform = "translateY(0)";
    renderPlaylist();

    if (autoPlay) playAudioSafely();
  }

  function positionButton() {
    if (window.innerWidth <= 820) {
      playlistHeartBtn.style.left = "";
      playlistHeartBtn.style.top = "";
      playlistHeartBtn.style.right = "";
      return;
    }
    if (!lyricsContainer) return;
    const rect = lyricsContainer.getBoundingClientRect();
    if (rect.width === 0) return;
    playlistHeartBtn.style.left = `${(rect.right + window.innerWidth) / 2}px`;
    playlistHeartBtn.style.top = `${rect.top + rect.height / 2}px`;
    playlistHeartBtn.style.right = "auto";
  }

  function centerLyricElement(el) {
    const containerHeight = lyricsContainer.clientHeight;
    const lineCenter = el.offsetTop + el.offsetHeight / 2;
    lyricsList.style.transform = `translateY(${containerHeight / 2 - lineCenter}px)`;
  }

  function syncLyrics() {
    const currentTime = audio.currentTime;
    const syncTime = currentTime + LYRIC_OFFSET;

    currentTimeEl.textContent = formatTime(currentTime);
    progressBar.value = currentTime;

    let newIndex = -1;
    for (let i = 0; i < lyricsData.length; i++) {
      if (syncTime >= lyricsData[i].time) newIndex = i;
      else break;
    }

    if (newIndex !== currentIndex) {
      const prev = document.getElementById(`line-${currentIndex}`);
      if (prev) prev.classList.remove("active");

      currentIndex = newIndex;
      if (currentIndex !== -1) {
        const curr = document.getElementById(`line-${currentIndex}`);
        if (curr) {
          curr.classList.add("active");
          centerLyricElement(curr);
        }
      } else {
        lyricsList.style.transform = "translateY(0)";
      }
    }

    if (!audio.paused && !audio.ended) {
      requestAnimationFrame(syncLyrics);
    }
  }

  function reset() {
    audio.pause();
    audio.currentTime = 0;
    currentIndex = -1;
    progressBar.value = 0;
    currentTimeEl.textContent = "0:00";
    playPauseBtn.textContent = "Play";
    document.querySelectorAll(".lyric-line").forEach((el) => el.classList.remove("active"));
    lyricsList.style.transform = "translateY(0)";
  }

  // Event wiring
  playlistHeartBtn.addEventListener("click", openPlaylist);
  playlistBackdrop.addEventListener("click", closePlaylist);
  closePlaylistBtn.addEventListener("click", closePlaylist);
  window.addEventListener("resize", positionButton);

  audio.addEventListener("loadedmetadata", () => {
    progressBar.max = audio.duration;
    totalDurationEl.textContent = formatTime(audio.duration);
  });

  audio.addEventListener("play", () => {
    playPauseBtn.textContent = "Pause";
    requestAnimationFrame(syncLyrics);
  });

  audio.addEventListener("pause", () => {
    playPauseBtn.textContent = "Play";
  });

  audio.addEventListener("ended", () => {
    playPauseBtn.textContent = "Play";
  });

  progressBar.addEventListener("input", () => {
    audio.currentTime = progressBar.value;
    syncLyrics();
  });

  volumeSlider.addEventListener("input", () => {
    audio.volume = volumeSlider.value;
    audio.muted = audio.volume === 0;
    muteBtn.textContent = audio.muted ? "🔇" : audio.volume < 0.5 ? "🔉" : "🔊";
  });

  muteBtn.addEventListener("click", () => {
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      audio.volume = lastVolume || 0.5;
      volumeSlider.value = audio.volume;
      muteBtn.textContent = audio.volume < 0.5 ? "🔉" : "🔊";
    } else {
      lastVolume = audio.volume;
      audio.muted = true;
      volumeSlider.value = 0;
      muteBtn.textContent = "🔇";
    }
  });

  playPauseBtn.addEventListener("click", () => {
    if (audio.paused) playAudioSafely();
    else audio.pause();
  });

  replayBtn.addEventListener("click", () => {
    audio.currentTime = 0;
    currentIndex = -1;
    document.querySelectorAll(".lyric-line").forEach((el) => el.classList.remove("active"));
    lyricsList.style.transform = "translateY(0)";
    playAudioSafely();
  });

  return {
    open: openPlaylist,
    close: closePlaylist,
    loadInitial: () => loadTrack(activeTrackIndex, false),
    loadTrack,
    positionButton,
    reset
  };
}