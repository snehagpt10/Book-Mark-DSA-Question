
(function() {
  // --- Always check you are on a problem/question page ---
  const url = window.location.href;
  let site = null;
  if (url.includes('leetcode.com/problems/')) {
    site = "leetcode";
  } else if (
    url.includes('geeksforgeeks.org/problems/') ||
    url.includes('geeksforgeeks.org/dsa/')     // covers more GFG problems
  ) {
    site = "gfg";
  } else {
    // Not a problem page
    return;
  }

  // If button already exists, don't add again (for SPA navigation)
  function tryInjectButton() {
    if (document.getElementById('bm-bookmark-btn')) return;

    // Get title/difficulty with maximum safety
    function getLeetCodeInfo() {
      let title = '';
      let h1 = document.querySelector('h1');
      if (h1 && h1.innerText) {
        title = h1.innerText.trim();
      }
      // Try to find colored difficulty badge, fallback to guess
      let difficulty = '';
      let diffEl = Array.from(document.querySelectorAll('span,div')).find(
        el => /(easy|medium|hard)/i.test(el.innerText)
      );
      if (diffEl) {
        let d = diffEl.innerText.toLowerCase();
        if (d.includes('easy')) difficulty = 'easy';
        else if (d.includes('medium')) difficulty = 'medium';
        else if (d.includes('hard')) difficulty = 'hard';
      }
      return { title, difficulty };
    }

    function getGFGInfo() {
      let title = '';
      let h3 = document.querySelector('h3.g-m-0');
      if (h3 && h3.innerText) {
        title = h3.innerText.trim();
      }
      // Fallback if selector doesn't exist
      if (!title) {
        // Try for other heading patterns
        let alt = document.querySelector("h1, h2, .entry-title, .practice-question-container h1");
        if (alt && alt.innerText) title = alt.innerText.trim();
      }
      // Remove detail suffixes from titles
      title = title.replace(/\|[\s\w]+$/,'').replace(/(\s+-\s+GeeksforGeeks)$/i, '').trim();

      // Try to find a difficulty element
      let difficulty = '';
      let strong = Array.from(document.querySelectorAll('strong')).find(
        el => /(easy|medium|hard)/i.test(el.innerText)
      );
      if (strong) {
        let d = strong.innerText.toLowerCase();
        if (d.includes('easy')) difficulty = 'easy';
        else if (d.includes('medium')) difficulty = 'medium';
        else if (d.includes('hard')) difficulty = 'hard';
      }
      return { title, difficulty };
    }

    // Create and style the floating bookmark button
    const btn = document.createElement('button');
    btn.id = 'bm-bookmark-btn';
    btn.title = 'Bookmark this question';
    btn.innerHTML = '➕';
    btn.style.position = 'fixed';
    btn.style.bottom = '32px';
    btn.style.right = '32px';
    btn.style.zIndex = 10000;
    btn.style.padding = '15px 16px';
    btn.style.borderRadius = '50%';
    btn.style.background = 'linear-gradient(135deg, #fff 60%, #e7effd)';
    btn.style.boxShadow = '0 3px 22px #1a3e6a15, 0 1.5px 6px #0987c040';
    btn.style.border = 'none';
    btn.style.cursor = 'pointer';
    btn.style.fontSize = '30px';
    btn.style.display = 'flex';
    btn.style.alignItems = 'center';
    btn.style.transition = '.18s box-shadow';
    btn.onmouseenter = () => btn.style.boxShadow = '0 5px 30px #388cff55, 0 2px 12px #0aa08135';
    btn.onmouseleave = () => btn.style.boxShadow = '0 3px 22px #1a3e6a15, 0 1.5px 6px #0987c040';

    btn.onclick = function() {
      let info = site === "leetcode" ? getLeetCodeInfo() : getGFGInfo();
      let questionTitle = info.title || document.title.replace(/ - LeetCode| \| Practice \| GeeksforGeeks/gi, '').trim();
      let difficulty = info.difficulty || '';
      // Ensure safe default for title
      if (!questionTitle) {
        questionTitle = prompt("Couldn't auto-detect question title. Please enter a short title:");
        if (!questionTitle) return;
      }
      try {
        chrome.storage.sync.get({ bookmarks: [] }, (data) => {
          let bookmarks = data.bookmarks || [];
          if (bookmarks.some(q => q.url === url)) {
            alert("Already bookmarked!");
            btn.innerHTML = "✅";
            setTimeout(()=>{ btn.innerHTML = '➕'; }, 900);
            return;
          }
          bookmarks.unshift({
            site, url, title: questionTitle, difficulty, notes: ""
          });
          chrome.storage.sync.set({ bookmarks }, () => {
            btn.innerHTML = "✅";
            setTimeout(()=>{ btn.innerHTML = '➕'; }, 1300);
          });
        });
      } catch (e) {
        // Context invalidated, ignore gracefully
      }
    };

    document.body.appendChild(btn);
  }

  // --- SPA/MutationObserver Support ---
  // Try inject now, and also watch for URL changes/content changes
  tryInjectButton();
  // For SPAs: observe main content changes and try injection again
  let lastUrl = url;
  setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      setTimeout(tryInjectButton, 500); // Wait for new page content to load
    }
    // Sometimes GFG/LC change DOM without changing URL...
    if (!document.getElementById('bm-bookmark-btn')) {
      setTimeout(tryInjectButton, 500);
    }
  }, 1200);
})();
