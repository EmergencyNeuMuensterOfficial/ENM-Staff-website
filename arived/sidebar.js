// Shared Sidebar Component
function renderSidebar(currentPage = '') {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    const pages = {
        'index.html': 'Startseite',
        'staffteam.html': 'Staff Team',
        'staffrules.html': 'Staff Regeln',
        'staff.homepage.html': 'Dashboard',
        'staff.chat.html': 'Team Chat'
    };

    const publicNav = `
        <a href="index.html" ${currentPage === 'index.html' ? 'class="active"' : ''}>
            <span class="icon">🏠</span>
            Startseite
        </a>
        <a href="staffteam.html" ${currentPage === 'staffteam.html' ? 'class="active"' : ''}>
            <span class="icon">👥</span>
            Staff Team
        </a>
    `;

    const staffNav = `
        <h3 class="sidebar-heading">Staff Bereich</h3>
        <nav class="sidebar-nav">
            <a href="staffrules.html" ${currentPage === 'staffrules.html' ? 'class="active"' : ''}>
                <span class="icon">📋</span>
                Staff Regeln
            </a>
            <a href="staff.homepage.html" ${currentPage === 'staff.homepage.html' ? 'class="active"' : ''}>
                <span class="icon">🎯</span>
                Dashboard
            </a>
            <a href="staff.chat.html" ${currentPage === 'staff.chat.html' ? 'class="active"' : ''}>
                <span class="icon">💬</span>
                Team Chat
            </a>
        </nav>
    `;

    sidebar.innerHTML = `
        <div class="sidebar-content">
            <div class="sidebar-logo">
                    <div class="sidebar-logo-icon"></div>
                    <div class="sidebar-logo-text">Emergency NeuMünster</div>
                </div>

            <div class="sidebar-section">
                <h3 class="sidebar-heading">Navigation</h3>
                <nav class="sidebar-nav">
                    ${publicNav}
                </nav>
            </div>

            <div id="staffNavSection" class="sidebar-section hidden">
                ${staffNav}
            </div>
        </div>

        <div class="sidebar-footer" id="sidebarFooter">
            <button class="btn btn-primary btn-block" onclick="showLoginModal && showLoginModal()">
                🔐 Anmelden
            </button>
        </div>
    `;

    // Update sidebar based on auth state
    if (typeof FirebaseAuth !== 'undefined') {
        FirebaseAuth.onAuthStateChanged(updateSidebarAuth);
    }
}

function updateSidebarAuth(authState) {
    const sidebarFooter = document.getElementById('sidebarFooter');
    const staffNavSection = document.getElementById('staffNavSection');
    
    if (!sidebarFooter) return;

    if (authState.isAuthenticated) {
        const user = authState.user;
        
        if (typeof FirebaseAuth !== 'undefined') {
            FirebaseAuth.isStaffMember(FirebaseAuth.getCurrentUser()).then(isStaff => {
                if (isStaff && staffNavSection) {
                    staffNavSection.classList.remove('hidden');
                }
            });
        }
        
        sidebarFooter.innerHTML = `
            <div class="user-info">
                <div class="user-avatar">👤</div>
                <div class="user-details">
                    <div class="user-name">${user.displayName}</div>
                    <div class="user-role">Mitglied</div>
                </div>
            </div>
            <a href="#" onclick="handleGlobalLogout(event)" class="btn btn-outline btn-block btn-sm" style="color: var(--secondary);">
                🚪 Abmelden
            </a>
        `;
    } else {
        if (staffNavSection) {
            staffNavSection.classList.add('hidden');
        }
        sidebarFooter.innerHTML = `
            <button class="btn btn-primary btn-block" onclick="window.location.href='index.html'">
                🔐 Anmelden
            </button>
        `;
    }
}

async function handleGlobalLogout(event) {
    if (event) event.preventDefault();
    if (confirm('Möchtest du dich wirklich abmelden?')) {
        if (typeof FirebaseAuth !== 'undefined') {
            await FirebaseAuth.logout();
        }
        window.location.href = 'index.html';
    }
}

// Auto-render sidebar on page load
document.addEventListener('DOMContentLoaded', () => {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    renderSidebar(currentPage);
});