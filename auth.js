// Authentication Handler

class AuthManager {
    constructor() {
        this.auth = window.firebaseAuth;
        this.database = window.firebaseDatabase;
        this.currentUser = null;
        
        // Check authentication state on load
        this.auth.onAuthStateChanged((user) => {
            this.handleAuthStateChange(user);
        });
    }

    async handleAuthStateChange(user) {
        if (user) {
            this.currentUser = user;
            await this.loadUserProfile(user);
            this.showDashboard();
        } else {
            this.currentUser = null;
            this.showLogin();
        }
    }

    async loadUserProfile(user) {
        try {
            // Try to get user profile from Realtime Database
            const userRef = this.database.ref('users/' + user.uid);
            const snapshot = await userRef.once('value');
            
            if (snapshot.exists()) {
                const userData = snapshot.val();
                this.updateUserDisplay(userData);
            } else {
                // Create basic user profile if it doesn't exist
                const basicProfile = {
                    email: user.email,
                    displayName: user.email.split('@')[0],
                    role: 'Staff Member',
                    createdAt: Date.now()
                };
                
                await userRef.set(basicProfile);
                this.updateUserDisplay(basicProfile);
            }
        } catch (error) {
            console.error("Error loading user profile:", error);
            // Use basic info from auth if database fails
            this.updateUserDisplay({
                email: user.email,
                displayName: user.email.split('@')[0],
                role: 'Staff Member'
            });
        }
    }

    updateUserDisplay(userData) {
        const userName = document.getElementById('user-name');
        const userRole = document.getElementById('user-role');
        const userInitials = document.getElementById('user-initials');

        if (userName && userData.displayName) {
            userName.textContent = userData.displayName;
        }

        if (userRole && userData.role) {
            userRole.textContent = userData.role;
        }

        if (userInitials) {
            const initials = userData.displayName 
                ? userData.displayName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)
                : 'ST';
            userInitials.textContent = initials;
        }
    }

    async login(email, password) {
        try {
            const userCredential = await this.auth.signInWithEmailAndPassword(email, password);
            return { success: true, user: userCredential.user };
        } catch (error) {
            return { success: false, error: this.getErrorMessage(error.code) };
        }
    }

    async logout() {
        try {
            await this.auth.signOut();
            return { success: true };
        } catch (error) {
            console.error("Logout error:", error);
            return { success: false, error: "Failed to logout" };
        }
    }

    showLogin() {
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('dashboard').style.display = 'none';
    }

    showDashboard() {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('dashboard').style.display = 'flex';
    }

    getErrorMessage(errorCode) {
        const errorMessages = {
            'auth/invalid-email': 'Invalid email address format.',
            'auth/user-disabled': 'This account has been disabled.',
            'auth/user-not-found': 'No account found with this email.',
            'auth/wrong-password': 'Incorrect password.',
            'auth/invalid-credential': 'Invalid email or password.',
            'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
            'auth/network-request-failed': 'Network error. Please check your connection.',
        };

        return errorMessages[errorCode] || 'An error occurred. Please try again.';
    }
}

// Initialize auth manager
let authManager;

document.addEventListener('DOMContentLoaded', () => {
    // Wait a bit for Firebase to initialize
    setTimeout(() => {
        authManager = new AuthManager();
        setupLoginForm();
        setupLogoutButton();
    }, 500);
});

function setupLoginForm() {
    const loginForm = document.getElementById('login-form');
    const errorMessage = document.getElementById('login-error');

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        
        // Disable form and show loading state
        submitBtn.disabled = true;
        submitBtn.style.opacity = '0.6';
        errorMessage.textContent = '';

        const result = await authManager.login(email, password);

        if (!result.success) {
            errorMessage.textContent = result.error;
            submitBtn.disabled = false;
            submitBtn.style.opacity = '1';
        }
    });
}

function setupLogoutButton() {
    const logoutBtn = document.getElementById('logout-btn');
    
    logoutBtn.addEventListener('click', async () => {
        const result = await authManager.logout();
        
        if (!result.success) {
            console.error("Logout failed:", result.error);
        }
    });
}