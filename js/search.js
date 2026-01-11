// T. Townsend Brown Archive - Search Functionality

let searchIndex = [];

// Load search index
async function loadSearchIndex() {
    try {
        const response = await fetch('data/search-index.json');
        searchIndex = await response.json();
        console.log('Search index loaded:', searchIndex.length, 'entries');
    } catch (error) {
        console.error('Error loading search index:', error);
    }
}

// Initialize search
document.addEventListener('DOMContentLoaded', function() {
    loadSearchIndex();

    const searchInput = document.getElementById('search-input');
    const searchResults = document.getElementById('search-results');

    if (searchInput) {
        searchInput.addEventListener('input', debounce(function(e) {
            const query = e.target.value.trim();
            if (query.length >= 2) {
                performSearch(query);
            } else {
                clearResults();
            }
        }, 300));

        // Handle enter key
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                const query = e.target.value.trim();
                if (query.length >= 2) {
                    performSearch(query);
                }
            }
        });
    }
});

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Perform search
function performSearch(query) {
    const results = [];
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/);

    searchIndex.forEach(entry => {
        let score = 0;
        const contentLower = entry.content.toLowerCase();
        const titleLower = entry.title.toLowerCase();

        // Check title matches (higher weight)
        queryWords.forEach(word => {
            if (titleLower.includes(word)) {
                score += 10;
            }
        });

        // Check content matches
        queryWords.forEach(word => {
            const regex = new RegExp(word, 'gi');
            const matches = (contentLower.match(regex) || []).length;
            score += matches;
        });

        // Check tags
        if (entry.tags) {
            entry.tags.forEach(tag => {
                if (tag.toLowerCase().includes(queryLower)) {
                    score += 5;
                }
            });
        }

        if (score > 0) {
            results.push({
                ...entry,
                score,
                excerpt: getExcerpt(entry.content, queryWords)
            });
        }
    });

    // Sort by score
    results.sort((a, b) => b.score - a.score);

    displayResults(results, query);
}

// Get excerpt with highlighted terms
function getExcerpt(content, queryWords) {
    const maxLength = 200;
    let bestStart = 0;
    let bestScore = 0;

    // Find the best position to start the excerpt
    for (let i = 0; i < content.length - maxLength; i += 50) {
        let score = 0;
        const segment = content.substr(i, maxLength).toLowerCase();
        queryWords.forEach(word => {
            if (segment.includes(word)) {
                score++;
            }
        });
        if (score > bestScore) {
            bestScore = score;
            bestStart = i;
        }
    }

    let excerpt = content.substr(bestStart, maxLength);

    // Clean up excerpt boundaries
    if (bestStart > 0) {
        excerpt = '...' + excerpt.substr(excerpt.indexOf(' ') + 1);
    }
    if (bestStart + maxLength < content.length) {
        excerpt = excerpt.substr(0, excerpt.lastIndexOf(' ')) + '...';
    }

    // Highlight search terms
    queryWords.forEach(word => {
        const regex = new RegExp(`(${escapeRegex(word)})`, 'gi');
        excerpt = excerpt.replace(regex, '<mark>$1</mark>');
    });

    return excerpt;
}

// Escape regex special characters
function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Display search results
function displayResults(results, query) {
    const container = document.getElementById('search-results');
    if (!container) return;

    if (results.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <p>No results found for "<strong>${escapeHtml(query)}</strong>"</p>
                <p class="text-muted">Try different keywords or browse the sections above.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <p class="results-count">${results.length} result${results.length !== 1 ? 's' : ''} for "<strong>${escapeHtml(query)}</strong>"</p>
        ${results.slice(0, 20).map(result => `
            <div class="search-result">
                <a href="${result.url}">
                    <h3>${escapeHtml(result.title)}</h3>
                </a>
                <span class="tag">${result.page}</span>
                <p class="excerpt">${result.excerpt}</p>
            </div>
        `).join('')}
    `;
}

// Clear results
function clearResults() {
    const container = document.getElementById('search-results');
    if (container) {
        container.innerHTML = '';
    }
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
