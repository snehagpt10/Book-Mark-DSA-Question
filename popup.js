// -- State
let allBookmarks = [];
let siteFilter = null; // null=all, or 'leetcode'/'gfg'
let diffFilter = null; // null=all, or 'easy' etc

// -- Element queries
const questionListDiv = document.getElementById('question-list');
const leetcodeFilterBtn = document.getElementById('leetcode-filter');
const gfgFilterBtn = document.getElementById('gfg-filter');
const easyFilterBtn = document.getElementById('easy-filter');
const mediumFilterBtn = document.getElementById('medium-filter');
const hardFilterBtn = document.getElementById('hard-filter');
const noteModal = document.getElementById('note-modal');
const noteModalTitle = document.getElementById('note-modal-title');
const noteModalContent = document.getElementById('note-modal-content');
const noteError = document.getElementById('note-error');
const noteWordCount = document.getElementById('note-word-count');
const cancelNoteBtn = document.getElementById('cancel-note');
const saveNoteBtn = document.getElementById('save-note');

let currentNoteIdx = -1;

// Load and render bookmarks from Chrome storage
function renderQuestions() {
  chrome.storage.sync.get({ bookmarks: [] }, (data) => {
    allBookmarks = data.bookmarks || [];
    let displayed = allBookmarks.filter(q =>
      (!siteFilter || q.site === siteFilter) &&
      (!diffFilter || q.difficulty === diffFilter)
    );
    questionListDiv.innerHTML = "";

    if (displayed.length === 0) {
      questionListDiv.innerHTML = '<p class="empty-list">No questions found for the selected filters.</p>';
      return;
    }

    displayed.forEach((q, i) => {
      let row = document.createElement('div');
      row.className = 'question-row';

      let dotClass = q.difficulty === 'easy' ? 'dot-easy' : q.difficulty === 'medium' ? 'dot-medium' : 'dot-hard';
      let dot = `<span class="q-dot ${dotClass}" title="${q.difficulty||''}"></span>`;
      row.innerHTML = `
        <span class="q-number">${i+1}.</span>
        <span class="q-title" title="${q.title}">${q.title}</span>
        
        <div class="q-actions">
          <button class="q-btn link" title="Open" data-url="${q.url}">
            <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
          </button>
          <button class="q-btn note" title="Add/Edit Notes" data-idx="${allBookmarks.indexOf(q)}">
            <svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>
          </button>
          <button class="q-btn delete" title="Delete" data-url="${q.url}">
            <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
          </button>
        </div>
      `;
      questionListDiv.appendChild(row);
    });

    // Attach actions after render
    document.querySelectorAll(".q-btn.link").forEach(btn =>
      btn.onclick = () => chrome.tabs.create({ url: btn.dataset.url })
    );
    document.querySelectorAll(".q-btn.note").forEach(btn =>
      btn.onclick = () => openNoteModal(Number(btn.dataset.idx))
    );
    document.querySelectorAll(".q-btn.delete").forEach(btn =>
      btn.onclick = () => deleteBookmark(btn.dataset.url)
    );
  });
}

// --- Notes Modal logic ---
function openNoteModal(idx) {
  currentNoteIdx = idx;
  let q = allBookmarks[idx];
  noteModalTitle.textContent = `Notes for "${q.title}"`;
  noteModalContent.value = q.notes || '';
  noteError.textContent = "";
  noteWordCount.textContent = countWords(noteModalContent.value) + "/30";
  noteModal.classList.add('show');
}
noteModalContent.oninput = function() {
  let words = countWords(noteModalContent.value);
  noteWordCount.textContent = words + "/30";
  noteError.textContent = words > 30 ? "Note can't exceed 30 words." : "";
  saveNoteBtn.disabled = words > 30;
};
saveNoteBtn.onclick = function() {
  let value = noteModalContent.value.trim();
  let words = countWords(value);
  if(words > 30) {
    noteError.textContent = "Note can't exceed 30 words.";
    return;
  }
  // save
  allBookmarks[currentNoteIdx].notes = value;
  chrome.storage.sync.set({ bookmarks: allBookmarks }, () => {
    noteModal.classList.remove('show');
    renderQuestions();
  });
};
cancelNoteBtn.onclick = function() {
  noteModal.classList.remove('show');
  currentNoteIdx = -1;
};
function countWords(s) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

// --- Delete Bookmark ---
function deleteBookmark(url) {
  if(confirm("Delete this bookmark?")) {
    allBookmarks = allBookmarks.filter(q => q.url !== url);
    chrome.storage.sync.set({bookmarks: allBookmarks}, renderQuestions);
  }
}

// --- Filter logic & Toggle CSS ---
function resetSiteBtnCSS() {
  leetcodeFilterBtn.classList.remove('selected');
  gfgFilterBtn.classList.remove('selected');
}
leetcodeFilterBtn.onclick = function() {
  if(siteFilter === 'leetcode') siteFilter=null; else siteFilter="leetcode";
  resetSiteBtnCSS();
  if(siteFilter==="leetcode") leetcodeFilterBtn.classList.add('selected');
  if(siteFilter==="gfg") gfgFilterBtn.classList.add('selected');
  renderQuestions();
};
gfgFilterBtn.onclick = function() {
  if(siteFilter === 'gfg') siteFilter=null; else siteFilter="gfg";
  resetSiteBtnCSS();
  if(siteFilter==="leetcode") leetcodeFilterBtn.classList.add('selected');
  if(siteFilter==="gfg") gfgFilterBtn.classList.add('selected');
  renderQuestions();
};
function resetDiffBtnCSS() {
  easyFilterBtn.classList.remove('selected');
  mediumFilterBtn.classList.remove('selected');
  hardFilterBtn.classList.remove('selected');
}
easyFilterBtn.onclick = function() {
  if(diffFilter === 'easy') diffFilter=null; else diffFilter='easy';
  resetDiffBtnCSS();
  if(diffFilter==='easy') easyFilterBtn.classList.add('selected');
  renderQuestions();
};
mediumFilterBtn.onclick = function() {
  if(diffFilter === 'medium') diffFilter=null; else diffFilter='medium';
  resetDiffBtnCSS();
  if(diffFilter==='medium') mediumFilterBtn.classList.add('selected');
  renderQuestions();
};
hardFilterBtn.onclick = function() {
  if(diffFilter === 'hard') diffFilter=null; else diffFilter='hard';
  resetDiffBtnCSS();
  if(diffFilter==='hard') hardFilterBtn.classList.add('selected');
  renderQuestions();
};

// --- Initial Render ---
renderQuestions();
