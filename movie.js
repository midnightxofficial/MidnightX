
import { db } from "./firebase.js";

import {
  doc,getDoc,setDoc,increment
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");
const openAd = params.get("openAd") === "1";

const poster = document.getElementById("detailPoster");
const title = document.getElementById("detailTitle");
const description = document.getElementById("detailDescription");
const detailStats = document.getElementById("detailStats");
const watchButton = document.getElementById("watchButton");
const downloadButton = document.getElementById("downloadButton");

const SMART_LINK =
  "https://asiafilm.org/4/0cc745e7843fcc2f88f81c9bbf993a3d";

// DETAILS PAGE NATIVE BANNER
const DETAILS_AD_SCRIPT =
  "https://brijmohan.org/21/024945f71780f47375e75408d5ae1e88";

const DETAILS_AD_CONTAINER =
  "container-024945f71780f47375e75408d5ae1e88";

const adKey = "movieAdOpened_" + movieId;

async function recordSiteVisit() {
  const key = "midnightx_site_visit_counted";

  try {
    if (sessionStorage.getItem(key) === "1") return;
    sessionStorage.setItem(key,"1");

    await setDoc(doc(db,"siteStats","traffic"),
      {views:increment(1)},{merge:true});
  } catch(error) {
    sessionStorage.removeItem(key);
    console.warn("Website counter error:",error);
  }
}

async function recordMovieView(id) {
  if (!id) return;

  const key = "midnightx_movie_view_" + id;

  try {
    if (sessionStorage.getItem(key) === "1") return;
    sessionStorage.setItem(key,"1");

    await setDoc(doc(db,"movieStats",id),
      {views:increment(1)},{merge:true});
  } catch(error) {
    sessionStorage.removeItem(key);
    console.warn("Movie counter error:",error);
  }
}

function openSmartLinkOnce() {
  if (!openAd || !movieId) return;

  if (sessionStorage.getItem(adKey) === "1") {
    sessionStorage.removeItem(adKey);
    window.history.replaceState(null,"",
      "movie.html?id=" + encodeURIComponent(movieId));
    return;
  }

  sessionStorage.setItem(adKey,"1");
  window.location.assign(SMART_LINK);
}

window.addEventListener("pageshow",event => {
  if (event.persisted && movieId) sessionStorage.removeItem(adKey);
});

function openOptionsPage(movie,type) {
  sessionStorage.setItem("midnightx_watch_" + movieId,movie.watchLink || "");
  sessionStorage.setItem("midnightx_download_" + movieId,movie.downloadLink || "");

  window.location.href =
    "options.html?id=" + encodeURIComponent(movieId) + "&type=" + type;
}

// DETAILS PAGE AD
function addDetailsNativeAd() {
  if (document.getElementById(DETAILS_AD_CONTAINER)) return;

  const adSection = document.createElement("section");
  adSection.className = "details-native-ad";

  const adContainer = document.createElement("div");
  adContainer.id = DETAILS_AD_CONTAINER;

  adSection.appendChild(adContainer);

  const buttonParent = watchButton.parentElement;

  if (buttonParent) {
    buttonParent.insertAdjacentElement("afterend",adSection);
  } else {
    description.parentElement.insertBefore(adSection,description);
  }

  const script = document.createElement("script");
  script.async = true;
  script.setAttribute("fetchpriority","high");
  script.setAttribute("data-cfasync","false");
  script.src = DETAILS_AD_SCRIPT;

  adContainer.appendChild(script);
}

function showMovie(movie) {
  poster.src = movie.poster || movie.posterUrl || "";
  poster.alt = movie.title || "Video Thumbnail";

  title.textContent = movie.title || "Untitled Video";
  description.textContent = movie.description || "Video details coming soon.";

  detailStats.textContent =
    "Views: " + (movie.displayViews || "0") +
    " | Recommendation: " + (movie.displayRecommendation || "0%");

  watchButton.href = "options.html?id=" + encodeURIComponent(movieId) + "&type=watch";
  downloadButton.href = "options.html?id=" + encodeURIComponent(movieId) + "&type=download";

  watchButton.onclick = event => {
    event.preventDefault();
    openOptionsPage(movie,"watch");
  };

  downloadButton.onclick = event => {
    event.preventDefault();
    openOptionsPage(movie,"download");
  };

  addDetailsNativeAd();
}

function showNotFound() {
  title.textContent = "Video Not Found";
  description.textContent = "Please return to Homepage.";
  detailStats.textContent = "";
  poster.src = "https://placehold.co/1280x720?text=Video+Not+Found";
  watchButton.removeAttribute("href");
  downloadButton.removeAttribute("href");
}

async function loadMovie() {
  if (!movieId) {
    showNotFound();
    return;
  }

  try {
    const movieSnap = await getDoc(doc(db,"movies",movieId));

    if (movieSnap.exists()) {
      const movie = movieSnap.data();
      showMovie(movie);

      await Promise.all([
        recordSiteVisit(),
        recordMovieView(movieId)
      ]);

      openSmartLinkOnce();
      return;
    }

    const localMovies = JSON.parse(localStorage.getItem("moviebdMovies") || "[]");
    const movie = localMovies.find(item => String(item.id) === String(movieId));

    if (movie) {
      showMovie(movie);
      await Promise.all([recordSiteVisit(),recordMovieView(movieId)]);
      openSmartLinkOnce();
    } else {
      showNotFound();
    }
  } catch(error) {
    console.error("Movie loading error:",error);

    try {
      const localMovies = JSON.parse(localStorage.getItem("moviebdMovies") || "[]");
      const movie = localMovies.find(item => String(item.id) === String(movieId));

      if (movie) {
        showMovie(movie);
        await Promise.all([recordSiteVisit(),recordMovieView(movieId)]);
        openSmartLinkOnce();
      } else {
        showNotFound();
      }
    } catch(localError) {
      showNotFound();
    }
  }
}

loadMovie();
