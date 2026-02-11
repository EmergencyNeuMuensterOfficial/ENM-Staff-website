// Main Application Logic with Firebase Realtime Database

class StaffPortalApp {
    constructor() {
        this.currentPage = 'announcements';
        this.database = window.firebaseDatabase;
        this.staffMembers = [];
        this.announcements = [];
        this.events = [];
        this.currentMonth = new Date();
        this.currentYear = new Date().getFullYear();
        this.announcementsListener = null;
        this.staffListener = null;
        this.eventsListener = null;
        this.init();
    }

    init() {
        this.setupNavigation();
        this.setupStaffFilters();
        this.setupRealtimeListeners();
        this.initCalendar();
    }

    // Setup realtime listeners for Firebase Realtime Database
    setupRealtimeListeners() {
        // Listen for announcements changes
        this.setupAnnouncementsListener();
        
        // Listen for staff members changes
        this.setupStaffListener();
        
        // Listen for events changes
        this.setupEventsListener();
    }

    setupAnnouncementsListener() {
        const announcementsRef = this.database.ref('announcements');
        
        this.announcementsListener = announcementsRef.on('value', (snapshot) => {
            const data = snapshot.val();
            
            if (data) {
                // Convert object to array and sort by timestamp
                this.announcements = Object.keys(data).map(key => ({
                    id: key,
                    ...data[key]
                })).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                
                this.renderAnnouncements();
            } else {
                this.announcements = [];
                this.renderEmptyAnnouncements();
            }
        }, (error) => {
            console.error("Error loading announcements:", error);
            this.renderEmptyAnnouncements();
        });
    }

    setupStaffListener() {
        const staffRef = this.database.ref('staff');
        
        this.staffListener = staffRef.on('value', (snapshot) => {
            const data = snapshot.val();
            
            if (data) {
                // Convert object to array
                this.staffMembers = Object.keys(data).map(key => ({
                    id: key,
                    ...data[key]
                }));
                
                this.renderStaffGrid();
            } else {
                this.staffMembers = [];
                this.renderEmptyStaff();
            }
        }, (error) => {
            console.error("Error loading staff:", error);
            this.renderEmptyStaff();
        });
    }

    // Render announcements
    renderAnnouncements() {
        const grid = document.getElementById('announcements-grid');
        if (!grid) return;

        grid.innerHTML = '';

        if (this.announcements.length === 0) {
            this.renderEmptyAnnouncements();
            return;
        }

        this.announcements.forEach((announcement, index) => {
            const card = this.createAnnouncementCard(announcement, index);
            grid.appendChild(card);
        });
    }

    renderEmptyAnnouncements() {
        const grid = document.getElementById('announcements-grid');
        if (!grid) return;

        grid.innerHTML = `
            <div class="empty-state">
                <h3>No Announcements</h3>
                <p>There are currently no announcements to display.</p>
            </div>
        `;
    }

    createAnnouncementCard(announcement, index) {
        const card = document.createElement('div');
        card.className = `announcement-card priority-${announcement.priority || 'low'}`;
        card.style.animationDelay = `${index * 0.1}s`;

        const priorityLabels = {
            'high': 'High Priority',
            'medium': 'Notice',
            'low': 'Info'
        };

        const timeAgo = this.getTimeAgo(announcement.timestamp);

        card.innerHTML = `
            <div class="announcement-header">
                <div class="announcement-badge ${announcement.priority || 'low'}">
                    ${priorityLabels[announcement.priority] || 'Info'}
                </div>
                <span class="announcement-time">${timeAgo}</span>
            </div>
            <h3 class="announcement-title">${this.escapeHtml(announcement.title || 'Untitled')}</h3>
            <p class="announcement-content">${this.escapeHtml(announcement.content || '')}</p>
            <div class="announcement-footer">
                <span class="announcement-author">${this.escapeHtml(announcement.author || 'Staff Team')}</span>
            </div>
        `;

        return card;
    }

    // Navigation System
    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item[data-page]');
        
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.getAttribute('data-page');
                this.navigateToPage(page);
            });
        });
    }

    navigateToPage(pageName) {
        // Update active nav item
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const activeNav = document.querySelector(`[data-page="${pageName}"]`);
        if (activeNav) {
            activeNav.classList.add('active');
        }

        // Update page content
        document.querySelectorAll('.page-content').forEach(page => {
            page.classList.remove('active');
        });

        const activePage = document.getElementById(`${pageName}-page`);
        if (activePage) {
            activePage.classList.add('active');
        }

        // Update header
        this.updateHeader(pageName);

        // Store current page
        this.currentPage = pageName;
    }

    updateHeader(pageName) {
        const pageTitle = document.getElementById('page-title');
        const breadcrumbCurrent = document.getElementById('breadcrumb-current');

        const pageTitles = {
            'announcements': 'Announcements',
            'staff': 'Staff Directory',
            'schedule': 'Schedule',
            'resources': 'Resources'
        };

        const title = pageTitles[pageName] || 'Dashboard';
        
        if (pageTitle) pageTitle.textContent = title;
        if (breadcrumbCurrent) breadcrumbCurrent.textContent = title;
    }

    // Render staff grid
    renderStaffGrid(filteredMembers = null) {
        const staffGrid = document.getElementById('staff-grid');
        if (!staffGrid) return;

        const members = filteredMembers || this.staffMembers;
        
        staffGrid.innerHTML = '';

        if (members.length === 0) {
            this.renderEmptyStaff();
            return;
        }

        members.forEach((member, index) => {
            const card = this.createStaffCard(member, index);
            staffGrid.appendChild(card);
        });
    }

    renderEmptyStaff() {
        const staffGrid = document.getElementById('staff-grid');
        if (!staffGrid) return;

        staffGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <h3>No Staff Members</h3>
                <p>Staff directory is currently empty.</p>
            </div>
        `;
    }

    createStaffCard(member, index) {
        const card = document.createElement('div');
        card.className = 'staff-card';
        card.style.animationDelay = `${index * 0.05}s`;

        // Generate initials if not provided
        const initials = member.initials || this.generateInitials(member.name);
        
        // Use provided color or generate one
        const color = member.color || this.generateColor(member.name);

        const iconURL = member.iconURL || "https://i.postimg.cc/DZncFh21/standard-(15).gif"

        card.innerHTML = `
    <div class="staff-avatar" style="background: linear-gradient(135deg, ${color}, ${this.adjustColor(color, -20)})">
        ${member.iconURL ? 
            `<img src="${iconURL}" alt="${member.name}" class="avatar-image" />` : 
            ''
        }
    </div>
    <div class="staff-name">${this.escapeHtml(member.name || 'Unknown')}</div>
    <div class="staff-rank">${this.escapeHtml(member.rank || 'Staff')}</div>
    
`;

        return card;
    }

    // Generate initials from name
    generateInitials(name) {
        if (!name) return 'ST';
        return name.split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
    }

    // Generate color from name (deterministic)
    generateColor(name) {
        if (!name) return '#ff3b3b';
        
        const colors = [
            '#ff3b3b', '#00d4ff', '#ffd700', '#00ff88',
            '#ff69b4', '#9370db', '#ff8c00', '#20b2aa'
        ];
        
        const hash = name.split('').reduce((acc, char) => {
            return char.charCodeAt(0) + ((acc << 5) - acc);
        }, 0);
        
        return colors[Math.abs(hash) % colors.length];
    }

    // Helper function to adjust color brightness
    adjustColor(color, amount) {
        const clamp = (num) => Math.min(Math.max(num, 0), 255);
        
        const num = parseInt(color.replace('#', ''), 16);
        const r = clamp((num >> 16) + amount);
        const g = clamp(((num >> 8) & 0x00FF) + amount);
        const b = clamp((num & 0x0000FF) + amount);
        
        return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
    }

    // Staff Filtering
    setupStaffFilters() {
        const searchInput = document.getElementById('staff-search');
        const rankFilter = document.getElementById('rank-filter');

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                this.filterStaff();
            });
        }

        if (rankFilter) {
            rankFilter.addEventListener('change', () => {
                this.filterStaff();
            });
        }
    }

    filterStaff() {
        const searchTerm = document.getElementById('staff-search')?.value.toLowerCase() || '';
        const rankFilter = document.getElementById('rank-filter')?.value || 'all';

        let filtered = this.staffMembers;

        // Filter by search term
        if (searchTerm) {
            filtered = filtered.filter(member => 
                (member.name || '').toLowerCase().includes(searchTerm) ||
                (member.rank || '').toLowerCase().includes(searchTerm)
            );
        }

        // Filter by rank
        if (rankFilter !== 'all') {
            filtered = filtered.filter(member => 
                (member.rank || '').toLowerCase() === rankFilter.toLowerCase()
            );
        }

        this.renderStaffGrid(filtered);
    }

    // Utility: Get time ago string
    getTimeAgo(timestamp) {
        if (!timestamp) return 'Recently';

        const now = Date.now();
        const diff = now - timestamp;
        
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) return days === 1 ? '1 day ago' : `${days} days ago`;
        if (hours > 0) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
        if (minutes > 0) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
        return 'Just now';
    }

    // Utility: Escape HTML to prevent XSS
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ===== CALENDAR & EVENTS SYSTEM =====
    
    initCalendar() {
        this.setupCalendarControls();
        this.renderCalendar();
    }

    setupEventsListener() {
        const eventsRef = this.database.ref('events');
        
        this.eventsListener = eventsRef.on('value', (snapshot) => {
            const data = snapshot.val();
            
            if (data) {
                // Convert object to array and sort by date
                this.events = Object.keys(data).map(key => ({
                    id: key,
                    ...data[key]
                })).sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
                
                this.renderCalendar();
                this.renderEventsList();
            } else {
                this.events = [];
                this.renderCalendar();
                this.renderEmptyEvents();
            }
        }, (error) => {
            console.error("Error loading events:", error);
            this.renderEmptyEvents();
        });
    }

    setupCalendarControls() {
        const prevBtn = document.getElementById('prev-month');
        const nextBtn = document.getElementById('next-month');
        const todayBtn = document.getElementById('today-btn');

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                this.currentMonth.setMonth(this.currentMonth.getMonth() - 1);
                this.renderCalendar();
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.currentMonth.setMonth(this.currentMonth.getMonth() + 1);
                this.renderCalendar();
            });
        }

        if (todayBtn) {
            todayBtn.addEventListener('click', () => {
                this.currentMonth = new Date();
                this.renderCalendar();
            });
        }
    }

    renderCalendar() {
        const grid = document.getElementById('calendar-grid');
        const monthDisplay = document.getElementById('current-month');
        
        if (!grid) return;

        const year = this.currentMonth.getFullYear();
        const month = this.currentMonth.getMonth();

        // Update month display
        if (monthDisplay) {
            const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                              'July', 'August', 'September', 'October', 'November', 'December'];
            monthDisplay.textContent = `${monthNames[month]} ${year}`;
        }

        grid.innerHTML = '';

        // Add day headers
        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        dayNames.forEach(day => {
            const header = document.createElement('div');
            header.className = 'calendar-day-header';
            header.textContent = day;
            grid.appendChild(header);
        });

        // Get first day of month and number of days
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        
        // Adjust for Monday start (getDay() returns 0 for Sunday)
        let startingDayOfWeek = firstDay.getDay();
        startingDayOfWeek = startingDayOfWeek === 0 ? 6 : startingDayOfWeek - 1;

        // Get previous month days
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        
        // Add previous month days
        for (let i = startingDayOfWeek - 1; i >= 0; i--) {
            const day = prevMonthLastDay - i;
            const dayElement = this.createCalendarDay(day, month - 1, year, true);
            grid.appendChild(dayElement);
        }

        // Add current month days
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const isToday = date.getTime() === today.getTime();
            const dayElement = this.createCalendarDay(day, month, year, false, isToday);
            grid.appendChild(dayElement);
        }

        // Add next month days to fill the grid
        const totalCells = grid.children.length - 7; // Subtract headers
        const remainingCells = 42 - totalCells; // 6 rows * 7 days
        
        for (let day = 1; day <= remainingCells; day++) {
            const dayElement = this.createCalendarDay(day, month + 1, year, true);
            grid.appendChild(dayElement);
        }

        this.renderEventsList();
    }

    createCalendarDay(day, month, year, otherMonth = false, isToday = false) {
        const dayElement = document.createElement('div');
        dayElement.className = `calendar-day ${otherMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}`;
        
        const dateKey = this.formatDateKey(new Date(year, month, day));
        const dayEvents = this.events.filter(event => {
            const eventDate = this.formatDateKey(new Date(event.timestamp));
            return eventDate === dateKey;
        });

        if (dayEvents.length > 0) {
            dayElement.classList.add('has-events');
        }

        dayElement.innerHTML = `
            <div class="day-number">${day}</div>
            <div class="day-events-indicator">
                ${dayEvents.slice(0, 3).map(event => 
                    `<div class="event-dot ${event.type || 'meeting'}"></div>`
                ).join('')}
            </div>
        `;

        return dayElement;
    }

    renderEventsList() {
        const eventsList = document.getElementById('events-list');
        if (!eventsList) return;

        const now = Date.now();
        const upcomingEvents = this.events
            .filter(event => event.timestamp >= now)
            .slice(0, 10); // Show max 10 upcoming events

        if (upcomingEvents.length === 0) {
            this.renderEmptyEvents();
            return;
        }

        eventsList.innerHTML = '';

        upcomingEvents.forEach(event => {
            const eventCard = this.createEventCard(event);
            eventsList.appendChild(eventCard);
        });
    }

    createEventCard(event) {
        const card = document.createElement('div');
        card.className = `event-card ${event.type || 'meeting'}`;

        const eventDate = new Date(event.timestamp);
        const dateStr = eventDate.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
        });
        const timeStr = eventDate.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });

        card.innerHTML = `
            <div class="event-date">${dateStr}</div>
            <div class="event-title">${this.escapeHtml(event.title || 'Untitled Event')}</div>
            <div class="event-details">
                <div class="event-detail-item">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    <span>${timeStr}</span>
                </div>
                ${event.location ? `
                    <div class="event-detail-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                            <circle cx="12" cy="10" r="3"></circle>
                        </svg>
                        <span>${this.escapeHtml(event.location)}</span>
                    </div>
                ` : ''}
            </div>
            <span class="event-type-badge ${event.type || 'meeting'}">
                ${this.getEventTypeLabel(event.type)}
            </span>
        `;

        return card;
    }

    renderEmptyEvents() {
        const eventsList = document.getElementById('events-list');
        if (!eventsList) return;

        eventsList.innerHTML = `
            <div class="empty-events">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <h4>No Upcoming Events</h4>
                <p>There are no scheduled events at this time.</p>
            </div>
        `;
    }

    getEventTypeLabel(type) {
        const labels = {
            'meeting': 'Meeting',
            'training': 'Training',
            'social': 'Social Event'
        };
        return labels[type] || 'Event';
    }

    formatDateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // Cleanup listeners when needed
    destroy() {
        if (this.announcementsListener) {
            this.database.ref('announcements').off('value', this.announcementsListener);
        }
        if (this.staffListener) {
            this.database.ref('staff').off('value', this.staffListener);
        }
        if (this.eventsListener) {
            this.database.ref('events').off('value', this.eventsListener);
        }
    }
}

// Initialize the app when DOM is ready
let app;

document.addEventListener('DOMContentLoaded', () => {
    // Wait for Firebase to initialize
    setTimeout(() => {
        app = new StaffPortalApp();
    }, 600);
});

// Smooth scrolling for internal links
document.addEventListener('click', (e) => {
    if (e.target.tagName === 'A' && e.target.getAttribute('href')?.startsWith('#')) {
        e.preventDefault();
        const target = document.querySelector(e.target.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    }
});

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Alt + 1-4 for quick navigation
    if (e.altKey && e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        const pages = ['announcements', 'staff', 'schedule', 'resources'];
        const pageIndex = parseInt(e.key) - 1;
        if (app && pages[pageIndex]) {
            app.navigateToPage(pages[pageIndex]);
        }
    }
});