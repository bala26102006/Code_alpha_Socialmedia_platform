class DataStore {
    constructor() {
        this.users = this.getFromStorage('users') || [];
        this.posts = this.getFromStorage('posts') || [];
        this.comments = this.getFromStorage('comments') || [];
        this.currentUser = this.getFromStorage('currentUser') || null;

        // Initialize with demo data if empty
        if (this.users.length === 0) {
            this.initializeDemoData();
        }
    }

    getFromStorage(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    }

    saveToStorage(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    initializeDemoData() {
        // Create demo users
        const demoUsers = [
            {
                id: this.generateId(),
                username: 'demo',
                password: 'demo123',
                fullName: 'Demo User',
                email: 'demo@example.com',
                bio: 'Welcome to SocialConnect! This is a demo account.',
                followers: [],
                following: [],
                createdAt: new Date().toISOString()
            }
        ];

        this.users = demoUsers;
        this.saveToStorage('users', this.users);
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // User methods
    registerUser(userData) {
        const existingUser = this.users.find(u => u.username === userData.username);
        if (existingUser) {
            throw new Error('Username already exists');
        }

        const newUser = {
            id: this.generateId(),
            username: userData.username,
            password: userData.password,
            fullName: userData.fullName,
            email: userData.email,
            bio: userData.bio || '',
            followers: [],
            following: [],
            createdAt: new Date().toISOString()
        };

        this.users.push(newUser);
        this.saveToStorage('users', this.users);
        return newUser;
    }

    loginUser(username, password) {
        const user = this.users.find(u => u.username === username && u.password === password);
        if (!user) {
            throw new Error('Invalid username or password');
        }
        this.currentUser = user;
        this.saveToStorage('currentUser', user);
        return user;
    }

    logoutUser() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
    }

    updateUser(userId, updates) {
        const userIndex = this.users.findIndex(u => u.id === userId);
        if (userIndex !== -1) {
            this.users[userIndex] = { ...this.users[userIndex], ...updates };
            this.saveToStorage('users', this.users);

            if (this.currentUser && this.currentUser.id === userId) {
                this.currentUser = this.users[userIndex];
                this.saveToStorage('currentUser', this.currentUser);
            }
        }
    }

    getUserById(userId) {
        return this.users.find(u => u.id === userId);
    }

    // Follow/Unfollow methods
    followUser(targetUserId) {
        const currentUserId = this.currentUser.id;
        const targetUser = this.getUserById(targetUserId);
        const currentUserData = this.getUserById(currentUserId);

        if (!currentUserData.following.includes(targetUserId)) {
            currentUserData.following.push(targetUserId);
            targetUser.followers.push(currentUserId);

            this.updateUser(currentUserId, { following: currentUserData.following });
            this.updateUser(targetUserId, { followers: targetUser.followers });
        }
    }

    unfollowUser(targetUserId) {
        const currentUserId = this.currentUser.id;
        const targetUser = this.getUserById(targetUserId);
        const currentUserData = this.getUserById(currentUserId);

        currentUserData.following = currentUserData.following.filter(id => id !== targetUserId);
        targetUser.followers = targetUser.followers.filter(id => id !== currentUserId);

        this.updateUser(currentUserId, { following: currentUserData.following });
        this.updateUser(targetUserId, { followers: targetUser.followers });
    }

    isFollowing(targetUserId) {
        return this.currentUser.following.includes(targetUserId);
    }

    // Post methods
    createPost(content) {
        const newPost = {
            id: this.generateId(),
            authorId: this.currentUser.id,
            content: content,
            likes: [],
            createdAt: new Date().toISOString()
        };

        this.posts.unshift(newPost);
        this.saveToStorage('posts', this.posts);
        return newPost;
    }

    deletePost(postId) {
        this.posts = this.posts.filter(p => p.id !== postId);
        this.comments = this.comments.filter(c => c.postId !== postId);
        this.saveToStorage('posts', this.posts);
        this.saveToStorage('comments', this.comments);
    }

    likePost(postId) {
        const post = this.posts.find(p => p.id === postId);
        if (post && !post.likes.includes(this.currentUser.id)) {
            post.likes.push(this.currentUser.id);
            this.saveToStorage('posts', this.posts);
        }
    }

    unlikePost(postId) {
        const post = this.posts.find(p => p.id === postId);
        if (post) {
            post.likes = post.likes.filter(id => id !== this.currentUser.id);
            this.saveToStorage('posts', this.posts);
        }
    }

    isPostLiked(postId) {
        const post = this.posts.find(p => p.id === postId);
        return post ? post.likes.includes(this.currentUser.id) : false;
    }

    getPostsByUser(userId) {
        return this.posts.filter(p => p.authorId === userId);
    }

    // Comment methods
    addComment(postId, content) {
        const newComment = {
            id: this.generateId(),
            postId: postId,
            authorId: this.currentUser.id,
            content: content,
            createdAt: new Date().toISOString()
        };

        this.comments.push(newComment);
        this.saveToStorage('comments', this.comments);
        return newComment;
    }

    getCommentsByPost(postId) {
        return this.comments.filter(c => c.postId === postId);
    }
}

// ===== UI Controller =====
class UIController {
    constructor(dataStore) {
        this.dataStore = dataStore;
        this.initializeElements();
        this.attachEventListeners();
        this.checkAuthStatus();
    }

    initializeElements() {
        // Pages
        this.authPage = document.getElementById('authPage');
        this.feedPage = document.getElementById('feedPage');
        this.profilePage = document.getElementById('profilePage');
        this.usersPage = document.getElementById('usersPage');

        // Auth elements
        this.loginForm = document.getElementById('loginForm');
        this.registerForm = document.getElementById('registerForm');
        this.navLinks = document.getElementById('navLinks');

        // Containers
        this.postsContainer = document.getElementById('postsContainer');
        this.userPostsContainer = document.getElementById('userPostsContainer');
        this.usersContainer = document.getElementById('usersContainer');
    }

    attachEventListeners() {
        // Auth
        document.getElementById('showRegister').addEventListener('click', (e) => {
            e.preventDefault();
            this.showRegisterForm();
        });

        document.getElementById('showLogin').addEventListener('click', (e) => {
            e.preventDefault();
            this.showLoginForm();
        });

        document.getElementById('loginBtn').addEventListener('click', () => this.handleLogin());
        document.getElementById('registerBtn').addEventListener('click', () => this.handleRegister());
        document.getElementById('logoutBtn').addEventListener('click', () => this.handleLogout());

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.currentTarget.dataset.page;
                this.navigateTo(page);
            });
        });

        // Posts
        document.getElementById('createPostBtn').addEventListener('click', () => this.handleCreatePost());

        // Profile
        document.getElementById('editProfileBtn').addEventListener('click', () => this.showEditProfileModal());
        document.getElementById('saveProfileBtn').addEventListener('click', () => this.handleSaveProfile());
        document.getElementById('cancelEditBtn').addEventListener('click', () => this.hideEditProfileModal());

        // Enter key support
        document.getElementById('loginPassword').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleLogin();
        });

        document.getElementById('postContent').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) this.handleCreatePost();
        });

        // Character counter for post
        document.getElementById('postContent').addEventListener('input', (e) => {
            const charCount = e.target.value.length;
            const charCountEl = document.getElementById('charCount');
            charCountEl.textContent = `${charCount} / 500`;
            if (charCount > 450) {
                charCountEl.style.color = 'var(--danger)';
            } else {
                charCountEl.style.color = 'var(--text-secondary)';
            }
        });
    }

    checkAuthStatus() {
        if (this.dataStore.currentUser) {
            this.showApp();
            this.navigateTo('feed');
        } else {
            this.showAuth();
        }
    }

    showAuth() {
        this.authPage.classList.add('active');
        this.feedPage.classList.remove('active');
        this.profilePage.classList.remove('active');
        this.usersPage.classList.remove('active');
        this.navLinks.style.display = 'none';
    }

    showApp() {
        this.authPage.classList.remove('active');
        this.navLinks.style.display = 'flex';
    }

    showLoginForm() {
        this.loginForm.classList.add('active');
        this.registerForm.classList.remove('active');
    }

    showRegisterForm() {
        this.registerForm.classList.add('active');
        this.loginForm.classList.remove('active');
    }

    handleLogin() {
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;

        if (!username || !password) {
            alert('Please fill in all fields');
            return;
        }

        try {
            this.dataStore.loginUser(username, password);
            this.showApp();
            this.navigateTo('feed');
            this.clearLoginForm();
        } catch (error) {
            alert(error.message);
        }
    }

    handleRegister() {
        const username = document.getElementById('registerUsername').value.trim();
        const fullName = document.getElementById('registerFullName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = document.getElementById('registerPassword').value;
        const bio = document.getElementById('registerBio').value.trim();

        if (!username || !fullName || !email || !password) {
            alert('Please fill in all required fields');
            return;
        }

        if (password.length < 6) {
            alert('Password must be at least 6 characters');
            return;
        }

        try {
            this.dataStore.registerUser({ username, fullName, email, password, bio });
            this.dataStore.loginUser(username, password);
            this.showApp();
            this.navigateTo('feed');
            this.clearRegisterForm();
        } catch (error) {
            alert(error.message);
        }
    }

    handleLogout() {
        if (confirm('Are you sure you want to logout?')) {
            this.dataStore.logoutUser();
            this.showAuth();
            this.showLoginForm();
        }
    }

    clearLoginForm() {
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';
    }

    clearRegisterForm() {
        document.getElementById('registerUsername').value = '';
        document.getElementById('registerFullName').value = '';
        document.getElementById('registerEmail').value = '';
        document.getElementById('registerPassword').value = '';
        document.getElementById('registerBio').value = '';
    }

    navigateTo(page) {
        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.page === page) {
                link.classList.add('active');
            }
        });

        // Show appropriate page
        this.feedPage.classList.remove('active');
        this.profilePage.classList.remove('active');
        this.usersPage.classList.remove('active');

        switch (page) {
            case 'feed':
                this.feedPage.classList.add('active');
                this.loadFeed();
                break;
            case 'profile':
                this.profilePage.classList.add('active');
                this.loadProfile();
                break;
            case 'users':
                this.usersPage.classList.add('active');
                this.loadUsers();
                break;
        }
    }

    // Feed functions
    handleCreatePost() {
        const content = document.getElementById('postContent').value.trim();

        if (!content) {
            alert('Please write something');
            return;
        }

        this.dataStore.createPost(content);
        document.getElementById('postContent').value = '';
        document.getElementById('charCount').textContent = '0 / 500';
        document.getElementById('charCount').style.color = 'var(--text-secondary)';
        this.loadFeed();
    }

    loadFeed() {
        this.postsContainer.innerHTML = '';
        const posts = this.dataStore.posts;

        if (posts.length === 0) {
            this.postsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No posts yet</h3>
                    <p>Be the first to share something!</p>
                </div>
            `;
            return;
        }

        posts.forEach(post => {
            this.postsContainer.appendChild(this.createPostElement(post));
        });
    }

    createPostElement(post) {
        const author = this.dataStore.getUserById(post.authorId);
        const isLiked = this.dataStore.isPostLiked(post.id);
        const isOwnPost = post.authorId === this.dataStore.currentUser.id;
        const comments = this.dataStore.getCommentsByPost(post.id);

        const postEl = document.createElement('div');
        postEl.className = 'post-card';
        postEl.innerHTML = `
            <div class="post-header">
                <div class="post-avatar">${this.getInitials(author.fullName)}</div>
                <div class="post-author-info">
                    <h4>${author.fullName}</h4>
                    <p>@${author.username} • ${this.formatDate(post.createdAt)}</p>
                </div>
            </div>
            <div class="post-content">${this.escapeHtml(post.content)}</div>
            <div class="post-actions">
                <button class="action-btn like-btn ${isLiked ? 'liked' : ''}" data-post-id="${post.id}">
                    ${isLiked ? '❤️' : '🤍'} ${post.likes.length}
                </button>
                <button class="action-btn comment-btn" data-post-id="${post.id}">
                    💬 ${comments.length}
                </button>
                ${isOwnPost ? `<button class="action-btn delete-btn" data-post-id="${post.id}">🗑️ Delete</button>` : ''}
            </div>
            <div class="comments-section" id="comments-${post.id}" style="display: none;">
                <div class="comment-input-container">
                    <input type="text" class="input-field comment-input" placeholder="Write a comment..." data-post-id="${post.id}">
                    <button class="btn-primary add-comment-btn" data-post-id="${post.id}">Post</button>
                </div>
                <div class="comments-list" id="comments-list-${post.id}">
                    ${this.renderComments(comments)}
                </div>
            </div>
        `;

        // Attach event listeners
        const likeBtn = postEl.querySelector('.like-btn');
        likeBtn.addEventListener('click', () => this.handleLike(post.id));

        const commentBtn = postEl.querySelector('.comment-btn');
        commentBtn.addEventListener('click', () => this.toggleComments(post.id));

        const addCommentBtn = postEl.querySelector('.add-comment-btn');
        addCommentBtn.addEventListener('click', () => this.handleAddComment(post.id));

        const commentInput = postEl.querySelector('.comment-input');
        commentInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleAddComment(post.id);
        });

        if (isOwnPost) {
            const deleteBtn = postEl.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', () => this.handleDeletePost(post.id));
        }

        return postEl;
    }

    renderComments(comments) {
        if (comments.length === 0) {
            return '<p class="empty-state" style="padding: 1rem;">No comments yet</p>';
        }

        return comments.map(comment => {
            const author = this.dataStore.getUserById(comment.authorId);
            return `
                <div class="comment">
                    <div class="comment-avatar">${this.getInitials(author.fullName)}</div>
                    <div class="comment-content">
                        <div class="comment-author">${author.fullName}</div>
                        <div class="comment-text">${this.escapeHtml(comment.content)}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    handleLike(postId) {
        if (this.dataStore.isPostLiked(postId)) {
            this.dataStore.unlikePost(postId);
        } else {
            this.dataStore.likePost(postId);
        }
        this.loadFeed();
    }

    handleDeletePost(postId) {
        if (confirm('Are you sure you want to delete this post?')) {
            this.dataStore.deletePost(postId);
            // Reload the current page
            if (this.feedPage.classList.contains('active')) {
                this.loadFeed();
            }
            if (this.profilePage.classList.contains('active')) {
                this.loadProfile();
            }
        }
    }

    toggleComments(postId) {
        const commentsSection = document.getElementById(`comments-${postId}`);
        commentsSection.style.display = commentsSection.style.display === 'none' ? 'block' : 'none';
    }

    handleAddComment(postId) {
        const input = document.querySelector(`.comment-input[data-post-id="${postId}"]`);
        const content = input.value.trim();

        if (!content) {
            alert('Please write a comment');
            return;
        }

        this.dataStore.addComment(postId, content);
        input.value = '';

        // Update comments list
        const commentsList = document.getElementById(`comments-list-${postId}`);
        const comments = this.dataStore.getCommentsByPost(postId);
        commentsList.innerHTML = this.renderComments(comments);

        // Update comment count
        this.loadFeed();
    }

    // Profile functions
    loadProfile() {
        const user = this.dataStore.currentUser;
        const userPosts = this.dataStore.getPostsByUser(user.id);

        document.getElementById('profileAvatar').textContent = this.getInitials(user.fullName);
        document.getElementById('profileName').textContent = user.fullName;
        document.getElementById('profileUsername').textContent = `@${user.username}`;
        document.getElementById('profileBio').textContent = user.bio || 'No bio yet';
        document.getElementById('profilePosts').textContent = userPosts.length;
        document.getElementById('profileFollowers').textContent = user.followers.length;
        document.getElementById('profileFollowing').textContent = user.following.length;

        this.userPostsContainer.innerHTML = '';
        if (userPosts.length === 0) {
            this.userPostsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No posts yet</h3>
                    <p>Share your first post!</p>
                </div>
            `;
        } else {
            userPosts.forEach(post => {
                this.userPostsContainer.appendChild(this.createPostElement(post));
            });
        }
    }

    showEditProfileModal() {
        const user = this.dataStore.currentUser;
        document.getElementById('editFullName').value = user.fullName;
        document.getElementById('editBio').value = user.bio;
        document.getElementById('editProfileModal').classList.add('active');
    }

    hideEditProfileModal() {
        document.getElementById('editProfileModal').classList.remove('active');
    }

    handleSaveProfile() {
        const fullName = document.getElementById('editFullName').value.trim();
        const bio = document.getElementById('editBio').value.trim();

        if (!fullName) {
            alert('Full name is required');
            return;
        }

        this.dataStore.updateUser(this.dataStore.currentUser.id, { fullName, bio });
        this.hideEditProfileModal();
        this.loadProfile();
    }

    // Users functions
    loadUsers() {
        this.usersContainer.innerHTML = '';
        const users = this.dataStore.users.filter(u => u.id !== this.dataStore.currentUser.id);

        if (users.length === 0) {
            this.usersContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No other users yet</h3>
                    <p>Invite your friends to join!</p>
                </div>
            `;
            return;
        }

        users.forEach(user => {
            const isFollowing = this.dataStore.isFollowing(user.id);
            const userCard = document.createElement('div');
            userCard.className = 'user-card';
            userCard.innerHTML = `
                <div class="user-avatar">${this.getInitials(user.fullName)}</div>
                <h3>${user.fullName}</h3>
                <p>@${user.username}</p>
                <p>${user.bio || 'No bio'}</p>
                <button class="btn-${isFollowing ? 'secondary' : 'primary'} follow-btn" data-user-id="${user.id}">
                    ${isFollowing ? 'Unfollow' : 'Follow'}
                </button>
            `;

            const followBtn = userCard.querySelector('.follow-btn');
            followBtn.addEventListener('click', () => this.handleFollow(user.id));

            this.usersContainer.appendChild(userCard);
        });
    }

    handleFollow(userId) {
        if (this.dataStore.isFollowing(userId)) {
            this.dataStore.unfollowUser(userId);
        } else {
            this.dataStore.followUser(userId);
        }
        this.loadUsers();
    }

    // Utility functions
    getInitials(name) {
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;
        return date.toLocaleDateString();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// ===== Initialize App =====
document.addEventListener('DOMContentLoaded', () => {
    const dataStore = new DataStore();
    const uiController = new UIController(dataStore);
});
