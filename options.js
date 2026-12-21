
const params = new URLSearchParams(window.location.search);

const movieId = params.get("id");
const type = params.get("type");

// নতুন SmartLink — শুধু চারটি Quality অপশনের জন্য
const SMART_LINK =
  "https://auctionr.org/4/f3bf56cb05e4d24dbcc9797afafcccf5";

const watchKey = "midnightx_watch_" + movieId;
const downloadKey = "midnightx_download_" + movieId;
const pendingKey = "midnightx_pending_" + movieId;

const pageTitle = document.getElementById("pageTitle");
const highButton = document.getElementById("highButton");
const lowButton = document.getElementById("lowButton");

function startSmartLink(action) {
  if (!movieId) {
    alert("Movie not found!");
    return;
  }

  const target =
    action === "watch"
      ? sessionStorage.getItem(watchKey)
      : sessionStorage.getItem(downloadKey);

  if (!target) {
    alert(
      action === "watch"
        ? "Watch link not available!"
        : "Download link not available!"
    );
    return;
  }

  sessionStorage.setItem(
    pendingKey,
    JSON.stringify({
      action: action,
      target: target
    })
  );

  window.location.assign(SMART_LINK);
}

// Watch পেজে শুধু Watch-এর দুটি অপশন
if (type === "watch") {
  pageTitle.textContent = "WATCH ONLINE";

  highButton.textContent = "VIEW HIGH-QUALITY";
  lowButton.textContent = "VIEW LOW-QUALITY";

  highButton.addEventListener("click", () => {
    startSmartLink("watch");
  });

  lowButton.addEventListener("click", () => {
    startSmartLink("watch");
  });

}

// Download পেজে শুধু Download-এর দুটি অপশন
else if (type === "download") {
  pageTitle.textContent = "DOWNLOAD";

  highButton.textContent = "DOWNLOAD HIGH-QUALITY";
  lowButton.textContent = "DOWNLOAD LOW-QUALITY";

  highButton.addEventListener("click", () => {
    startSmartLink("download");
  });

  lowButton.addEventListener("click", () => {
    startSmartLink("download");
  });

}

else {
  pageTitle.textContent = "Invalid Option";
  highButton.style.display = "none";
  lowButton.style.display = "none";
}

// SmartLink থেকে Back করলে নির্বাচিত কাজ চালু হবে
function runPendingAction() {
  if (!movieId) return;

  const pending = sessionStorage.getItem(pendingKey);

  if (!pending) return;

  sessionStorage.removeItem(pendingKey);

  let data;

  try {
    data = JSON.parse(pending);
  } catch (error) {
    console.error("Pending action error:", error);
    return;
  }

  if (!data.target) return;

  window.location.assign(data.target);
}

window.addEventListener("pageshow", runPendingAction);
