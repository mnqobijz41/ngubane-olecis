// ==================== NAVBAR SCROLL ====================
window.addEventListener('scroll', () => {
    const navbar = document.getElementById('mainNavbar');
    if (navbar) {
        if (window.scrollY > 50) navbar.classList.add('scrolled');
        else navbar.classList.remove('scrolled');
    }
});

// ==================== GALLERY (loads from Supabase) ====================
const SUPABASE_URL = 'https://tdrknmudghkbntmnhtol.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tksNkgDKQqHuXmb-_mXRWw_LpUWXRuV';

const CATEGORIES = [
    ['decking', 'Decking'],
    ['fencing-retaining-walls', 'Fencing and Retaining Walls'],
    ['home-building', 'Home Building'],
    ['landscaping-paving', 'Landscaping and Paving'],
    ['renovation', 'Renovation'],
    ['roofing', 'Roofing'],
    ['wall-repairs', 'Wall Repairs']
];

function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function initGallery() {
    const grid = document.getElementById('galleryGrid');
    const filterBar = document.getElementById('filterBar');
    const backBtn = document.getElementById('backBtn');
    const backButton = document.getElementById('backButton');
    const sectionTitle = document.getElementById('sectionTitle');
    const breadcrumb = document.getElementById('breadcrumbCurrent') || {};

    let byCat = {};
    let currentPhotos = [];
    let currentIndex = 0;

    // Build the filter buttons
    filterBar.innerHTML =
        `<button class="filter-btn active" data-view="all">All Projects</button>` +
        CATEGORIES.map(([k, l]) => `<button class="filter-btn" data-view="${k}">${l}</button>`).join('');

    grid.innerHTML = '<p class="text-center text-muted">Loading photos...</p>';

    // Load photos from the database
    let photos = [];
    try {
        const r = await fetch(
            `${SUPABASE_URL}/rest/v1/photos?select=id,category,title,image_url,sort_order&order=sort_order.asc,id.asc`,
            { headers: { apikey: SUPABASE_KEY }, cache: 'no-store' }
        );
        if (!r.ok) throw new Error('HTTP ' + r.status);
        photos = await r.json();
    } catch (err) {
        grid.innerHTML = '<p class="text-center text-muted">Photos could not be loaded right now. Please try again later.</p>';
        return;
    }
    CATEGORIES.forEach(([k]) => { byCat[k] = photos.filter(p => p.category === k); });

    function setActive(view) {
        filterBar.querySelectorAll('.filter-btn').forEach(b =>
            b.classList.toggle('active', b.dataset.view === view));
    }

    function renderAll() {
        setActive('all');
        backBtn.style.display = 'none';
        sectionTitle.style.display = 'none';
        breadcrumb.textContent = 'Gallery';
        const cards = CATEGORIES.filter(([k]) => byCat[k].length).map(([k, l]) => `
            <div class="col-sm-6 col-lg-4">
                <div class="gallery-card category-card" data-category="${k}">
                    <img src="${esc(byCat[k][0].image_url)}" alt="${esc(l)}" class="gallery-img" loading="lazy">
                    <div class="gallery-overlay">
                        <div class="gallery-info">
                            <h6>${esc(l)}</h6>
                            <p>${byCat[k].length} photos</p>
                        </div>
                        <div class="gallery-zoom"><i class="bi bi-folder2-open"></i></div>
                    </div>
                </div>
            </div>`).join('');
        grid.innerHTML = cards || '<p class="text-center text-muted">Project photos coming soon.</p>';
    }

    function openCategory(key) {
        const label = CATEGORIES.find(c => c[0] === key)[1];
        setActive(key);
        backBtn.style.display = 'block';
        breadcrumb.textContent = label;
        sectionTitle.style.display = 'block';
        sectionTitle.querySelector('.gallery-section-heading').textContent = label;
        currentPhotos = byCat[key];
        if (!currentPhotos.length) {
            grid.innerHTML = '<p class="text-center text-muted">No photos in this folder yet.</p>';
            return;
        }
        grid.innerHTML = currentPhotos.map((p, i) => `
            <div class="col-sm-6 col-lg-4">
                <div class="gallery-card photo-card" data-index="${i}">
                    <img src="${esc(p.image_url)}" alt="${esc(p.title)}" class="gallery-img" loading="lazy">
                    <div class="gallery-overlay">
                        <div class="gallery-info"><h6>${esc(p.title)}</h6></div>
                        <div class="gallery-zoom"><i class="bi bi-zoom-in"></i></div>
                    </div>
                </div>
            </div>`).join('');
    }

    function showLightbox(i) {
        currentIndex = i;
        const p = currentPhotos[i];
        document.getElementById('lightboxImg').src = p.image_url;
        document.getElementById('lightboxTitle').textContent = p.title || '';
        document.getElementById('lightboxLocation').textContent = '';
        document.getElementById('lightboxCounter').textContent = `${i + 1} / ${currentPhotos.length}`;
    }

    // Clicks
    filterBar.addEventListener('click', e => {
        const b = e.target.closest('.filter-btn');
        if (!b) return;
        if (b.dataset.view === 'all') renderAll();
        else openCategory(b.dataset.view);
    });
    backButton.addEventListener('click', renderAll);

    grid.addEventListener('click', e => {
        const cat = e.target.closest('.category-card');
        if (cat) { openCategory(cat.dataset.category); return; }
        const ph = e.target.closest('.photo-card');
        if (ph) {
            showLightbox(parseInt(ph.dataset.index, 10));
            bootstrap.Modal.getOrCreateInstance(document.getElementById('lightboxModal')).show();
        }
    });

    document.getElementById('lightboxNext').addEventListener('click', () =>
        showLightbox((currentIndex + 1) % currentPhotos.length));
    document.getElementById('lightboxPrev').addEventListener('click', () =>
        showLightbox((currentIndex - 1 + currentPhotos.length) % currentPhotos.length));

    renderAll();
}

if (document.getElementById('galleryGrid')) initGallery();

// ==================== CONTACT FORMS ====================
const forms = document.querySelectorAll('#contactForm, #quoteForm');
const successMsg = document.getElementById('successMessage');

forms.forEach(form => {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = new FormData(form);
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: data,
                headers: { 'Accept': 'application/json' }
            });
            if (response.ok) {
                form.reset();
                if (successMsg) {
                    successMsg.style.display = 'flex';
                    setTimeout(() => successMsg.style.display = 'none', 4000);
                }
            }
        } catch (error) {
            console.error('Form error:', error);
        }
    });
});