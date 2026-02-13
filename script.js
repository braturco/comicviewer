const gistUrl = 'https://gist.githubusercontent.com/funkyhippo/7124af521a105945a4df6a331c9fce59/raw/';

let comicData = null;
let currentChapter = null;
let currentPageIndex = 0;
let isStoryMode = false;

async function fetchComicData() {
    try {
        const response = await fetch(gistUrl);
        comicData = await response.json();
        populateChapterList();
    } catch (error) {
        console.error('Error fetching comic data:', error);
        alert('Failed to load comic data. Please try again later.');
    }
}

function populateChapterList() {
    const chaptersUl = document.getElementById('chapters');
    const chapterKeys = Object.keys(comicData.chapters).sort((a, b) => parseInt(b) - parseInt(a));
    
    chapterKeys.forEach(key => {
        const li = document.createElement('li');
        li.textContent = comicData.chapters[key].title;
        li.addEventListener('click', () => openChapter(key));
        chaptersUl.appendChild(li);
    });
}

function openChapter(chapterKey) {
    currentChapter = chapterKey;
    currentPageIndex = 0;
    document.getElementById('chapter-list').style.display = 'none';
    document.getElementById('viewer').style.display = 'block';
    document.getElementById('current-chapter-title').textContent = comicData.chapters[chapterKey].title;
    updateStoryChapterInfo();
    updatePage();
}

function updateStoryChapterInfo() {
    document.getElementById('story-chapter-info').textContent = `Chapter ${currentChapter}`;
}

function updatePage() {
    const images = comicData.chapters[currentChapter].groups['/r/OnePunchMan'];
    const leftImg = document.getElementById('left-page');
    const rightImg = document.getElementById('right-page');
    const loadingElement = document.getElementById('loading');
    const wrapper = document.getElementById('pages-wrapper');
    
    // Show loading
    loadingElement.style.display = 'block';
    leftImg.style.display = 'none';
    rightImg.style.display = 'none';
    rightImg.classList.remove('story-active');
    rightImg.onclick = null;
    
    // Decode URLs
    const getDirectUrl = (index) => {
        if (index >= images.length) return null;
        const proxyUrl = images[index];
        const b64 = proxyUrl.split('/').pop();
        return atob(b64);
    };
    
    if (isStoryMode) {
        // Story mode: single page
        const imageUrl = getDirectUrl(currentPageIndex);
        if (!imageUrl) {
            loadingElement.textContent = 'End of chapter';
            return;
        }
        rightImg.src = imageUrl;
        rightImg.onload = () => {
            loadingElement.style.display = 'none';
            rightImg.style.display = 'block';
            rightImg.classList.add('story-active');
            rightImg.onclick = (e) => {
                const rect = rightImg.getBoundingClientRect();
                const x = e.clientX - rect.left;
                if (x < rect.width / 2) {
                    nextPage();
                } else {
                    prevPage();
                }
            };
        };
        rightImg.onerror = () => loadingElement.textContent = 'Failed to load image';
        document.getElementById('page-info').textContent = `${currentPageIndex + 1} / ${images.length}`;
        document.getElementById('story-page-info').textContent = `${currentPageIndex + 1} / ${images.length}`;
        document.getElementById('prev-page').disabled = currentPageIndex === 0;
        document.getElementById('next-page').disabled = currentPageIndex >= images.length - 1;
    } else {
        // Book mode: two pages
        const rightUrl = getDirectUrl(currentPageIndex);
        const leftUrl = getDirectUrl(currentPageIndex + 1);
        
        // Update page info
        let pageText = `${currentPageIndex + 1}`;
        if (leftUrl) pageText += `-${currentPageIndex + 2}`;
        pageText += ` / ${images.length}`;
        document.getElementById('page-info').textContent = pageText;
        
        // Disable buttons
        document.getElementById('prev-page').disabled = currentPageIndex === 0;
        document.getElementById('next-page').disabled = currentPageIndex + 1 >= images.length;
        
        // Load images
        let loadedCount = 0;
        const onLoad = () => {
            loadedCount++;
            if (loadedCount === (leftUrl ? 2 : 1)) {
                loadingElement.style.display = 'none';
                rightImg.style.display = 'block';
                if (leftUrl) leftImg.style.display = 'block';
            }
        };
        
        rightImg.onload = onLoad;
        rightImg.src = rightUrl;
        if (leftUrl) {
            leftImg.onload = onLoad;
            leftImg.src = leftUrl;
        } else {
            onLoad(); // If no left, still hide loading after right
        }
        
        rightImg.onerror = () => loadingElement.textContent = 'Failed to load image';
        if (leftUrl) leftImg.onerror = () => loadingElement.textContent = 'Failed to load image';
    }
}

function prevPage() {
    if (isStoryMode) {
        if (currentPageIndex > 0) {
            currentPageIndex--;
            updatePage();
        } else {
            // Beginning of chapter, load previous chapter
            loadPrevChapter();
        }
    } else {
        if (currentPageIndex > 0) {
            const wrapper = document.getElementById('pages-wrapper');
            wrapper.classList.add('flip-prev');
            setTimeout(() => {
                currentPageIndex = Math.max(0, currentPageIndex - 2);
                updatePage();
                wrapper.classList.remove('flip-prev');
            }, 500);
        }
    }
}

function nextPage() {
    const images = comicData.chapters[currentChapter].groups['/r/OnePunchMan'];
    if (isStoryMode) {
        if (currentPageIndex < images.length - 1) {
            currentPageIndex++;
            updatePage();
        } else {
            // End of chapter, load next chapter
            loadNextChapter();
        }
    } else {
        if (currentPageIndex + 1 < images.length) {
            const wrapper = document.getElementById('pages-wrapper');
            wrapper.classList.add('flip-next');
            setTimeout(() => {
                currentPageIndex += 2;
                updatePage();
                wrapper.classList.remove('flip-next');
            }, 500);
        }
    }
}

function backToChapters() {
    document.getElementById('viewer').style.display = 'none';
    document.getElementById('chapter-list').style.display = 'block';
}

function loadNextChapter() {
    const chapterKeys = Object.keys(comicData.chapters).sort((a, b) => parseInt(b) - parseInt(a));
    const currentIndex = chapterKeys.indexOf(currentChapter);
    if (currentIndex > 0) { // Since sorted descending, next is previous in array
        const nextChapterKey = chapterKeys[currentIndex - 1];
        currentChapter = nextChapterKey;
        currentPageIndex = 0;
        document.getElementById('current-chapter-title').textContent = comicData.chapters[nextChapterKey].title;
        updateStoryChapterInfo();
        updatePage();
    } else {
        // No more chapters
        const loadingElement = document.getElementById('loading');
        loadingElement.textContent = 'End of comic';
        loadingElement.style.display = 'block';
    }
}

function loadPrevChapter() {
    const chapterKeys = Object.keys(comicData.chapters).sort((a, b) => parseInt(b) - parseInt(a));
    const currentIndex = chapterKeys.indexOf(currentChapter);
    if (currentIndex < chapterKeys.length - 1) {
        const prevChapterKey = chapterKeys[currentIndex + 1];
        currentChapter = prevChapterKey;
        const images = comicData.chapters[prevChapterKey].groups['/r/OnePunchMan'];
        currentPageIndex = images.length - 1; // Go to last page of previous chapter
        document.getElementById('current-chapter-title').textContent = comicData.chapters[prevChapterKey].title;
        updateStoryChapterInfo();
        updatePage();
    }
}

// Event listeners
document.getElementById('back-to-chapters').addEventListener('click', backToChapters);
document.getElementById('prev-page').addEventListener('click', prevPage);
document.getElementById('next-page').addEventListener('click', nextPage);

document.getElementById('toggle-mode').addEventListener('click', () => {
    isStoryMode = !isStoryMode;
    const button = document.getElementById('toggle-mode');
    button.textContent = isStoryMode ? 'Book Mode' : 'Story Mode';
    document.getElementById('viewer').classList.toggle('story-mode', isStoryMode);
    if (isStoryMode) {
        document.body.style.overflow = 'hidden';
        document.querySelector('main').style.padding = '0';
    } else {
        document.body.style.overflow = '';
        document.querySelector('main').style.padding = '';
    }
    updatePage();
});

document.getElementById('story-back-button').addEventListener('click', backToChapters);

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (document.getElementById('viewer').style.display !== 'none') {
        if (e.key === 'ArrowLeft') {
            prevPage();
        } else if (e.key === 'ArrowRight') {
            nextPage();
        } else if (e.key === 'Escape') {
            backToChapters();
        }
    }
});

// Initialize
fetchComicData();

setTimeout(() => {
    const header = document.querySelector('header');
    header.classList.add('hidden');
}, 1000);

const header = document.querySelector('header');
header.addEventListener('mouseenter', () => {
    header.classList.remove('hidden');
});
header.addEventListener('mouseleave', () => {
    setTimeout(() => {
        header.classList.add('hidden');
    }, 1000); // Delay before hiding again
});

// Initialize
fetchComicData();