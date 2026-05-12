// Global Startup State
let gigsData = [];
let displayedGigs = [];
let currentPage = 1;
const itemsPerPage = 5;

// Initialize Startup UI
document.addEventListener('DOMContentLoaded', async () => {
    console.log("TaskHub Initializing...");
    try {
        await fetchJobs();
        resetAndRender(gigsData);
        
        if (typeof L !== 'undefined') {
            initSmallMap();
        }
        
        setupInfiniteScroll();
        setupLocationFeatures();
        setupNavigation();
        setupCategoryFiltering();
        setupAdvancedFilters();
        setupAddJobForm();
        setupNotifications(); // New
        console.log("TaskHub Ready!");
    } catch (err) {
        console.error("Initialization failed:", err);
    }
});

// Fetch from upgraded backend
async function fetchJobs() {
    try {
        const response = await fetch('http://127.0.0.1:3000/api/jobs');
        if (response.ok) {
            gigsData = await response.json();
            return;
        }
        throw new Error("Backend reachable but DB offline");
    } catch (e) { 
        console.warn("Backend offline, loading demo/simulation data...");
        gigsData = [
            { id: 101, title: 'Expert Home Cleaning', description: 'Looking for professional home cleaning. All tools provided.', category: 'Cleaning', budget: 1500, location: 'Mumbai' },
            { id: 102, title: 'iPhone Screen Repair', description: 'Cracked screen needs fixing. Parts available.', category: 'Tech', budget: 3000, location: 'Delhi' },
            { id: 103, title: 'Grocery Delivery', description: 'Quick delivery needed for daily essentials.', category: 'Delivery', budget: 200, location: 'Bangalore' },
            { id: 104, title: 'House Painting', description: 'Experienced painters needed for a 2BHK flat.', category: 'Repair', budget: 8000, location: 'Mumbai' },
            { id: 105, title: 'Math Tutor', description: '10th grade student needs help with Algebra.', category: 'Tutor', budget: 500, location: 'Pune' }
        ];
    } finally {
        const trigger = document.getElementById('infinite-scroll-trigger');
        if (trigger && gigsData.length > 0) trigger.innerHTML = "Viewing latest local gigs";
    }
}

// Reset and initial render
function resetAndRender(gigs) {
    displayedGigs = gigs;
    currentPage = 1;
    const container = document.getElementById('gigs-container');
    if (container) container.innerHTML = '';
    loadMore();
}

// LinkedIn Style Feed Rendering
function loadMore() {
    const container = document.getElementById('gigs-container');
    if (!container) return;

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageItems = displayedGigs.slice(start, end);

    if (pageItems.length === 0 && currentPage === 1) {
        container.innerHTML = `<div style="text-align:center; padding:40px; color:#9CA3AF">No gigs found matching your filters.</div>`;
        return;
    }

    if (pageItems.length === 0) {
        const trigger = document.getElementById('infinite-scroll-trigger');
        if (trigger) trigger.innerHTML = "No more gigs near you.";
        return;
    }

    const fragment = document.createDocumentFragment();
    pageItems.forEach(gig => {
        fragment.appendChild(createGigCard(gig));
    });
    container.appendChild(fragment);
    currentPage++;
}

function createGigCard(gig) {
    const card = document.createElement('div');
    card.className = 'feed-card';
    
    const keywords = {
        'cleaner': 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800',
        'delivery': 'https://images.unsplash.com/photo-1580915411954-282cb1b0d780?w=800',
        'tech': 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800',
        'repair': 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800',
        'tutor': 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800'
    };
    
    let imgUrl = gig.image_url;
    
    if (!imgUrl) {
        imgUrl = 'https://images.unsplash.com/photo-1454165833767-131f8b965b61?w=800';
        for (const key in keywords) {
            if (gig.title.toLowerCase().includes(key) || gig.category.toLowerCase().includes(key)) {
                imgUrl = keywords[key];
                break;
            }
        }
    }

    const posterName = gig.poster_name || "Aman Khan";
    const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(posterName)}&background=random`;

    card.innerHTML = `
        <div class="card-header">
            <div class="employer-profile">
                <img src="${avatar}" alt="Employer">
                <div class="employer-info">
                    <span class="name">${posterName}</span>
                    <span class="meta"><i class="ph-fill ph-seal-check" style="color:#4F46E5"></i> Verified Expert • Hyperlocal</span>
                </div>
            </div>
            <button class="social-btn"><i class="ph ph-dots-three-outline-vertical"></i></button>
        </div>
        
        <div class="card-visual">
            <img src="${imgUrl}" alt="${gig.title}" onerror="this.src='https://images.unsplash.com/photo-1454165833767-131f8b965b61?w=800'">
            <div class="budget-tag">₹${gig.budget.toLocaleString()}</div>
        </div>

        <div class="card-content">
            <h3>${gig.title}</h3>
            <p>${gig.description}</p>
        </div>

        <div class="card-interactions">
            <div class="social-btns">
                <button class="social-btn like-btn" onclick="toggleLike(this)">
                    <i class="ph ph-heart"></i> <span>24</span>
                </button>
                <button class="social-btn">
                    <i class="ph ph-chat-circle"></i> <span>8</span>
                </button>
                <button class="social-btn">
                    <i class="ph ph-share-network"></i>
                </button>
            </div>
            <button class="view-btn" onclick="location.href='chat.html?jobId=${gig.id}'">View Details</button>
        </div>
    `;
    return card;
}

function toggleLike(btn) {
    const icon = btn.querySelector('i');
    const span = btn.querySelector('span');
    let count = parseInt(span.innerText);
    
    if (btn.classList.toggle('liked')) {
        icon.className = 'ph-fill ph-heart';
        span.innerText = count + 1;
    } else {
        icon.className = 'ph ph-heart';
        span.innerText = count - 1;
    }
}

function setupInfiniteScroll() {
    window.addEventListener('scroll', () => {
        const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
        if (scrollTop + clientHeight >= scrollHeight - 50) {
            loadMore();
        }
    });
}

function setupCategoryFiltering() {
    const container = document.getElementById('categories-container');
    if (!container) return;

    container.addEventListener('click', (e) => {
        const btn = e.target.closest('.cat-pill');
        if (!btn) return;

        container.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');

        const category = btn.dataset.category;
        const filtered = category === 'All' 
            ? gigsData 
            : gigsData.filter(g => g.category.toLowerCase().includes(category.toLowerCase()));
        
        resetAndRender(filtered);
    });
}

function setupAdvancedFilters() {
    const distInput = document.getElementById('distance-filter');
    const budgetInput = document.getElementById('budget-filter');
    const timeFilter = document.getElementById('time-filter');

    const updateFilters = () => {
        if(distInput) document.getElementById('distance-value').innerText = `${distInput.value}km`;
        if(budgetInput) document.getElementById('budget-value').innerText = `₹${budgetInput.value}+`;
        
        const filtered = gigsData.filter(g => {
            const budgetMatch = budgetInput ? g.budget >= parseInt(budgetInput.value) : true;
            return budgetMatch;
        });
        resetAndRender(filtered);
    };

    if(distInput) distInput.oninput = updateFilters;
    if(budgetInput) budgetInput.oninput = updateFilters;
    if(timeFilter) timeFilter.onchange = updateFilters;
}

// Map Logic
let smallMap;
let currentMarker;

function initSmallMap() {
    const coords = [19.0760, 72.8777];
    smallMap = L.map('small-map', {
        zoomControl: false, attributionControl: false
    }).setView(coords, 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(smallMap);
    updateMapMarker(coords[0], coords[1]);
    
    const container = document.getElementById('small-map-container');
    if (container) {
        container.onclick = () => {
            const center = smallMap.getCenter();
            location.href = `map.html?lat=${center.lat}&lng=${center.lng}`;
        };
    }
}

function updateMapMarker(lat, lng) {
    if (currentMarker) smallMap.removeLayer(currentMarker);
    const markerIcon = L.divIcon({
        html: '<i class="ph-fill ph-map-pin" style="color: #4f46e5; font-size: 32px;"></i>',
        className: 'custom-pin', iconSize: [32, 32], iconAnchor: [16, 32]
    });
    currentMarker = L.marker([lat, lng], { icon: markerIcon }).addTo(smallMap);
}

function setupLocationFeatures() {
    const currentLocBtn = document.getElementById('use-current-loc');
    const searchInput = document.getElementById('location-search');
    const loader = document.getElementById('location-loader');
    const locationNameLabel = document.getElementById('selected-location-name');

    if (currentLocBtn) {
        currentLocBtn.onclick = () => {
            if (!navigator.geolocation) return alert("Geolocation not supported.");
            if (loader) loader.style.display = 'flex';
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    await syncLocation(pos.coords.latitude, pos.coords.longitude, true);
                    if (loader) loader.style.display = 'none';
                },
                () => { if (loader) loader.style.display = 'none'; },
                { enableHighAccuracy: true, timeout: 5000 }
            );
        };
    }

    if (searchInput) {
        let debounce;
        searchInput.oninput = (e) => {
            clearTimeout(debounce);
            const query = e.target.value.trim();
            if (query.length < 3) return;
            debounce = setTimeout(async () => {
                if (loader) loader.style.display = 'flex';
                try {
                    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
                    const data = await res.json();
                    if (data && data.length > 0) {
                        await syncLocation(parseFloat(data[0].lat), parseFloat(data[0].lon), false, data[0].display_name.split(',')[0]);
                    }
                } catch (e) {}
                if (loader) loader.style.display = 'none';
            }, 800);
        };
    }

    async function syncLocation(lat, lng, reverse = false, manualName = "") {
        if (smallMap) smallMap.flyTo([lat, lng], 14, { animate: true, duration: 1.5 });
        updateMapMarker(lat, lng);
        let name = manualName;
        if (reverse) {
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
                const data = await res.json();
                name = data.display_name.split(',')[0];
            } catch (e) { name = "Current Location"; }
        }
        if (name && locationNameLabel) locationNameLabel.innerHTML = `<i class="ph-fill ph-navigation-arrow"></i> ${name}`;
        if (name && searchInput) searchInput.value = name;
    }
}

function setupAddJobForm() {
    const form = document.getElementById('post-job-form');
    if (!form) return;

    const autoLocBtn = document.getElementById('auto-loc');
    const jobLocInput = document.getElementById('job-location');

    if (autoLocBtn) {
        autoLocBtn.onclick = () => {
            if (!navigator.geolocation) return alert("Geolocation not supported");
            navigator.geolocation.getCurrentPosition((pos) => {
                const { latitude, longitude } = pos.coords;
                jobLocInput.value = `📍 ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
                autoLocBtn.innerHTML = `<i class="ph ph-check"></i> Located`;
            });
        };
    }
}

// --- REAL-TIME NOTIFICATIONS ---
let socket;
function setupNotifications() {
    const bellBtn = document.querySelector('.nav-icon:has(.ph-bell)');
    const panel = document.getElementById('notification-panel');
    
    if (bellBtn) {
        // Add badge element if not exists
        if (!bellBtn.querySelector('.notif-badge')) {
            const badge = document.createElement('div');
            badge.className = 'notif-badge';
            bellBtn.appendChild(badge);
        }

        bellBtn.onclick = (e) => {
            e.stopPropagation();
            panel.classList.toggle('active');
            bellBtn.querySelector('.notif-badge').classList.remove('active');
        };
    }

    // Close panel on click outside
    document.addEventListener('click', () => panel.classList.remove('active'));
    panel.onclick = (e) => e.stopPropagation();

    // Initialize Socket.io
    try {
        socket = io('http://localhost:3000');
        
        socket.on('notification', (notif) => {
            addNotificationToUI(notif);
            showBrowserNotification(notif);
        });

        console.log("Socket connected to Real-Time Hub");
    } catch (e) {
        console.warn("Socket initialization failed - running in local mode");
    }
}

function addNotificationToUI(notif) {
    const list = document.getElementById('notif-list');
    const badge = document.querySelector('.notif-badge');
    if (!list) return;

    // Remove empty state
    const empty = list.querySelector('.notif-empty');
    if (empty) empty.remove();

    const item = document.createElement('div');
    item.className = 'notif-item';
    
    let icon = 'ph ph-info';
    let title = 'System Update';
    let desc = 'New activity on TaskHub';

    if (notif.type === 'nearby-job') {
        icon = 'ph ph-map-pin';
        title = 'New Gig Nearby!';
        desc = `${notif.data.title} - ₹${notif.data.budget} in ${notif.data.location}`;
    }

    item.innerHTML = `
        <div class="notif-icon"><i class="${icon}"></i></div>
        <div class="notif-content">
            <div class="notif-title">${title}</div>
            <div class="notif-desc">${desc}</div>
        </div>
    `;

    list.prepend(item);
    if (badge) badge.classList.add('active');
}

function clearNotifications() {
    const list = document.getElementById('notif-list');
    if (list) list.innerHTML = '<div class="notif-empty">No new notifications</div>';
}

function showBrowserNotification(notif) {
    if (Notification.permission === "granted") {
        new Notification("TaskHub Alert", {
            body: notif.data.title || "New update available",
            icon: "https://ui-avatars.com/api/?name=TH&background=4f46e5&color=fff"
        });
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission();
    }
}

function setupNavigation() {

    const addGigBtn = document.getElementById('add-job-btn');
    const aiBtn = document.getElementById('ai-assistant-btn');
    if (addGigBtn) addGigBtn.onclick = () => location.href = 'add-job.html';
    if (aiBtn) aiBtn.onclick = () => location.href = 'ai-assistant.html';
}

