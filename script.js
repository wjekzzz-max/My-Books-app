class BookCurator {
    constructor() {
        this.books = JSON.parse(localStorage.getItem('curatedBooks')) || [];
        this.currentBook = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.renderLibrary();
    }

    bindEvents() {
        // Navigation
        document.getElementById('searchBtn').addEventListener('click', () => this.showSection('search'));
        document.getElementById('libraryBtn').addEventListener('click', () => this.showSection('library'));

        // Search
        document.getElementById('searchButton').addEventListener('click', () => this.searchBooks());
        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchBooks();
        });

        // Modals
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }

    showSection(section) {
        // Update nav buttons
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(section + 'Btn').classList.add('active');

        // Show section
        document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
        document.getElementById(section + 'Section').classList.add('active');

        if (section === 'library') {
            this.renderLibrary();
        }
    }

    async searchBooks() {
        const query = document.getElementById('searchInput').value.trim();
        if (!query) return;

        const resultsContainer = document.getElementById('searchResults');
        resultsContainer.innerHTML = '<div class="loading">도서를 검색하고 있습니다...</div>';

        try {
            const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=20`);
            const data = await response.json();

            if (data.items && data.items.length > 0) {
                this.renderSearchResults(data.items);
            } else {
                resultsContainer.innerHTML = '<div class="empty-state"><h3>검색 결과가 없습니다</h3><p>다른 검색어를 시도해보세요</p></div>';
            }
        } catch (error) {
            console.error('Search error:', error);
            resultsContainer.innerHTML = '<div class="empty-state"><h3>검색 오류</h3><p>나중에 다시 시도해주세요</p></div>';
        }
    }

    renderSearchResults(books) {
        const resultsContainer = document.getElementById('searchResults');
        resultsContainer.innerHTML = books.map(book => {
            const volumeInfo = book.volumeInfo;
            const thumbnail = volumeInfo.imageLinks?.thumbnail || 'https://via.placeholder.com/80x120?text=표지+없음';
            const description = volumeInfo.description ? 
                volumeInfo.description.substring(0, 150) + '...' : 
                '설명이 없습니다';

            return `
                <div class="book-card">
                    <div class="book-info">
                        <img src="${thumbnail}" alt="${volumeInfo.title}" class="book-cover">
                        <div class="book-details">
                            <h3>${volumeInfo.title}</h3>
                            <div class="book-author">${volumeInfo.authors?.join(', ') || '저자 미상'}</div>
                            <div class="book-description">${description}</div>
                            <button class="add-book-btn" onclick="bookCurator.addBook('${book.id}')">
                                서재에 추가
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    async addBook(bookId) {
        try {
            const response = await fetch(`https://www.googleapis.com/books/v1/volumes/${bookId}`);
            const bookData = await response.json();
            const volumeInfo = bookData.volumeInfo;

            const book = {
                id: bookId,
                title: volumeInfo.title,
                authors: volumeInfo.authors || ['저자 미상'],
                description: volumeInfo.description || '설명이 없습니다',
                thumbnail: volumeInfo.imageLinks?.thumbnail || 'https://via.placeholder.com/150x225?text=표지+없음',
                isbn: volumeInfo.industryIdentifiers?.[0]?.identifier || null,
                addedDate: new Date().toISOString(),
                recommendations: {
                    music: [],
                    travel: []
                }
            };

            // Check if book already exists
            if (this.books.find(b => b.id === bookId)) {
                alert('이 도서는 이미 서재에 있습니다!');
                return;
            }

            this.books.push(book);
            this.saveBooks();
            alert('도서가 서재에 추가되었습니다!');
            
            // Switch to library view
            this.showSection('library');
        } catch (error) {
            console.error('Error adding book:', error);
            alert('도서 추가 중 오류가 발생했습니다. 다시 시도해주세요.');
        }
    }

    renderLibrary() {
        const libraryGrid = document.getElementById('libraryGrid');
        
        if (this.books.length === 0) {
            libraryGrid.innerHTML = `
                <div class="empty-state">
                    <h3>서재가 비어있습니다</h3>
                    <p>도서를 검색하고 추가하여 추천을 큐레이션해보세요!</p>
                </div>
            `;
            return;
        }

        libraryGrid.innerHTML = this.books.map(book => `
            <div class="library-book">
                <div class="library-book-header">
                    <img src="${book.thumbnail}" alt="${book.title}" class="library-book-cover">
                    <div class="library-book-info">
                        <h3>${book.title}</h3>
                        <div class="library-book-author">${book.authors.join(', ')}</div>
                        <div class="recommendations-summary">
                            <div class="rec-count">🎵 ${book.recommendations.music.length}개 음악</div>
                            <div class="rec-count">✈️ ${book.recommendations.travel.length}개 여행지</div>
                        </div>
                    </div>
                </div>
                <div class="book-actions">
                    <button class="action-btn view-btn" onclick="bookCurator.viewBook('${book.id}')">
                        상세보기
                    </button>
                    <button class="action-btn add-rec-btn" onclick="bookCurator.showRecommendForm('${book.id}')">
                        추천 추가
                    </button>
                </div>
            </div>
        `).join('');
    }

    viewBook(bookId) {
        const book = this.books.find(b => b.id === bookId);
        if (!book) return;

        const modal = document.getElementById('bookModal');
        const detailsContainer = document.getElementById('bookDetails');

        detailsContainer.innerHTML = `
            <div class="book-detail-header">
                <img src="${book.thumbnail}" alt="${book.title}" class="book-detail-cover">
                <div class="book-detail-info">
                    <h2>${book.title}</h2>
                    <div class="book-detail-author">${book.authors.join(', ')}</div>
                    <div class="book-detail-description">${book.description}</div>
                </div>
            </div>

            <div class="recommendations-section">
                <h3>🎵 음악 추천 (${book.recommendations.music.length}개)</h3>
                ${book.recommendations.music.length > 0 ? 
                    book.recommendations.music.map(rec => `
                        <div class="recommendation-item">
                            <div class="rec-title">${rec.title}</div>
                            <div class="rec-meta">${rec.artist} • ${rec.genre}</div>
                            <div class="rec-comment">"${rec.comment}"</div>
                        </div>
                    `).join('') :
                    '<p style="color: #999; font-style: italic;">아직 음악 추천이 없습니다. 첫 번째 추천을 추가해보세요!</p>'
                }
            </div>

            <div class="recommendations-section">
                <h3>✈️ 여행지 추천 (${book.recommendations.travel.length}개)</h3>
                ${book.recommendations.travel.length > 0 ?
                    book.recommendations.travel.map(rec => `
                        <div class="recommendation-item">
                            <div class="rec-title">${rec.location}</div>
                            <div class="rec-meta">테마: ${rec.theme}</div>
                            <div class="rec-comment">"${rec.comment}"</div>
                        </div>
                    `).join('') :
                    '<p style="color: #999; font-style: italic;">아직 여행지 추천이 없습니다. 첫 번째 추천을 추가해보세요!</p>'
                }
            </div>

            <div class="form-actions" style="margin-top: 2rem;">
                <button class="btn btn-primary" onclick="bookCurator.showRecommendForm('${book.id}')">
                    추천 추가하기
                </button>
            </div>
        `;

        modal.style.display = 'block';
    }

    showRecommendForm(bookId) {
        const book = this.books.find(b => b.id === bookId);
        if (!book) return;

        this.currentBook = book;
        const modal = document.getElementById('recommendModal');
        const formContainer = document.getElementById('recommendForm');

        formContainer.innerHTML = `
            <h2>"${book.title}"에 대한 추천 추가</h2>
            
            <div class="form-group">
                <label>추천 유형</label>
                <select id="recType" onchange="bookCurator.toggleRecommendationForm()">
                    <option value="">유형을 선택하세요...</option>
                    <option value="music">🎵 음악 추천</option>
                    <option value="travel">✈️ 여행지 추천</option>
                </select>
            </div>

            <div id="musicForm" style="display: none;">
                <div class="form-group">
                    <label>곡 제목 *</label>
                    <input type="text" id="songTitle" placeholder="곡 제목을 입력하세요">
                </div>
                <div class="form-group">
                    <label>아티스트 *</label>
                    <input type="text" id="artist" placeholder="아티스트 이름을 입력하세요">
                </div>
                <div class="form-group">
                    <label>장르</label>
                    <input type="text" id="genre" placeholder="예: 재즈, 록, 클래식">
                </div>
                <div class="form-group">
                    <label>이 음악이 책과 어울리는 이유는? *</label>
                    <textarea id="musicComment" placeholder="이 곡/음악이 책의 분위기, 주제, 또는 느낌과 어떻게 어울리는지 설명해주세요..."></textarea>
                </div>
            </div>

            <div id="travelForm" style="display: none;">
                <div class="form-group">
                    <label>여행지 *</label>
                    <input type="text" id="location" placeholder="예: 파리, 프랑스 또는 교토, 일본">
                </div>
                <div class="form-group">
                    <label>여행 테마</label>
                    <select id="travelTheme">
                        <option value="">테마를 선택하세요...</option>
                        <option value="모험">모험</option>
                        <option value="힐링">힐링</option>
                        <option value="성찰">성찰</option>
                        <option value="로맨스">로맨스</option>
                        <option value="미스터리">미스터리</option>
                        <option value="문화">문화</option>
                        <option value="자연">자연</option>
                        <option value="역사">역사</option>
                        <option value="영성">영성</option>
                        <option value="도시">도시</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>이 장소가 책과 어울리는 이유는? *</label>
                    <textarea id="travelComment" placeholder="이 여행지가 책의 배경, 분위기, 또는 주제와 어떻게 어울리는지 설명해주세요..."></textarea>
                </div>
            </div>

            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="document.getElementById('recommendModal').style.display='none'">
                    취소
                </button>
                <button type="button" class="btn btn-primary" onclick="bookCurator.saveRecommendation()">
                    추천 저장
                </button>
            </div>
        `;

        modal.style.display = 'block';
    }

    toggleRecommendationForm() {
        const recType = document.getElementById('recType').value;
        const musicForm = document.getElementById('musicForm');
        const travelForm = document.getElementById('travelForm');

        musicForm.style.display = recType === 'music' ? 'block' : 'none';
        travelForm.style.display = recType === 'travel' ? 'block' : 'none';
    }

    saveRecommendation() {
        const recType = document.getElementById('recType').value;
        
        if (!recType) {
            alert('추천 유형을 선택해주세요');
            return;
        }

        if (recType === 'music') {
            const title = document.getElementById('songTitle').value.trim();
            const artist = document.getElementById('artist').value.trim();
            const genre = document.getElementById('genre').value.trim() || '미지정';
            const comment = document.getElementById('musicComment').value.trim();

            if (!title || !artist || !comment) {
                alert('필수 항목(*)을 모두 입력해주세요');
                return;
            }

            this.currentBook.recommendations.music.push({
                title,
                artist,
                genre,
                comment,
                addedDate: new Date().toISOString()
            });
        } else if (recType === 'travel') {
            const location = document.getElementById('location').value.trim();
            const theme = document.getElementById('travelTheme').value || '일반';
            const comment = document.getElementById('travelComment').value.trim();

            if (!location || !comment) {
                alert('필수 항목(*)을 모두 입력해주세요');
                return;
            }

            this.currentBook.recommendations.travel.push({
                location,
                theme,
                comment,
                addedDate: new Date().toISOString()
            });
        }

        this.saveBooks();
        document.getElementById('recommendModal').style.display = 'none';
        alert('추천이 성공적으로 추가되었습니다!');
        this.renderLibrary();
    }

    saveBooks() {
        localStorage.setItem('curatedBooks', JSON.stringify(this.books));
    }
}

// Initialize the application
const bookCurator = new BookCurator();