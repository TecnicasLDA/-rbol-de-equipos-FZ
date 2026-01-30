// =====================
// ESTADO GLOBAL
// =====================
let treeData = null;
let currentEquipoId = null;
let sidebarCollapsed = false;
let isResizing = false;
let sidebarWidth = 320; // 80 * 4 = 320px (w-80 en Tailwind)
let isMobile = window.innerWidth <= 768;

// =====================
// INICIALIZACIÓN
// =====================
document.addEventListener('DOMContentLoaded', async () => {
    checkMobile();
    setupEventListeners();
    setupSidebarResize();
    await loadInitialData();
    hideLoading();
});

// Detectar cambios en el tamaño de la ventana
window.addEventListener('resize', () => {
    const wasMobile = isMobile;
    checkMobile();
    
    // Si cambiamos de móvil a desktop o viceversa, resetear sidebar
    if (wasMobile !== isMobile) {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (isMobile) {
            sidebar.classList.remove('collapsed');
            overlay.classList.remove('active');
        } else {
            sidebar.classList.remove('mobile-open');
            overlay.classList.remove('active');
        }
    }
});

// =====================
// FUNCIONES MÓVIL
// =====================
function checkMobile() {
    isMobile = window.innerWidth <= 768;
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    
    if (isMobile) {
        // En móvil: toggle clase mobile-open y overlay
        sidebar.classList.toggle('mobile-open');
        overlay.classList.toggle('active');
    } else {
        // En desktop: comportamiento original
        sidebarCollapsed = !sidebarCollapsed;
        sidebar.classList.toggle('collapsed');
        
        const toggleBtn = document.getElementById('toggleSidebar');
        toggleBtn.innerHTML = sidebarCollapsed 
            ? '<i class="fas fa-bars text-xl"></i>' 
            : '<i class="fas fa-bars text-xl"></i>';
    }
}

function closeMobileSidebar() {
    if (isMobile) {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        sidebar.classList.remove('mobile-open');
        overlay.classList.remove('active');
    }
}

// =====================
// CONFIGURACIÓN DE EVENTOS
// =====================
function setupEventListeners() {
    // Toggle sidebar
    document.getElementById('toggleSidebar').addEventListener('click', toggleSidebar);
    
    // Cerrar sidebar al hacer clic en overlay (móvil)
    document.getElementById('sidebarOverlay').addEventListener('click', closeMobileSidebar);
    
    // Búsqueda
    const searchInput = document.getElementById('searchInput');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => performSearch(e.target.value), 300);
    });
    
    // Cerrar resultados de búsqueda al hacer clic fuera
    document.addEventListener('click', (e) => {
        if (!e.target.closest('#searchInput') && !e.target.closest('#searchResults')) {
            document.getElementById('searchResults').classList.add('hidden');
        }
    });
}

// =====================
// CARGA INICIAL DE DATOS
// =====================
async function loadInitialData() {
    try {
        // Cargar árbol completo
        const response = await fetch('/api/tree');
        const result = await response.json();
        
        if (result.success) {
            treeData = result.data;
            renderTree(treeData, document.getElementById('treeContainer'));
        } else {
            showError('Error al cargar el árbol: ' + result.error);
        }
        
        // Cargar estadísticas
        const statsResponse = await fetch('/api/stats');
        const statsResult = await statsResponse.json();
        
        if (statsResult.success) {
            document.getElementById('totalEquipos').textContent = statsResult.data.total_equipos;
        }
    } catch (error) {
        showError('Error de conexión: ' + error.message);
    }
}

// =====================
// RENDERIZADO DEL ÁRBOL
// =====================
function renderTree(nodes, container, level = 0) {
    nodes.forEach(node => {
        const hasChildren = node.children && node.children.length > 0;
        
        // Crear elemento del árbol
        const itemDiv = document.createElement('div');
        itemDiv.className = 'mb-1';
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'tree-item flex items-center py-2 px-2 rounded';
        contentDiv.dataset.equipoId = node.id;
        
        // Toggle para expandir/contraer
        if (hasChildren) {
            const toggle = document.createElement('span');
            toggle.className = 'tree-toggle text-gray-500';
            toggle.innerHTML = '<i class="fas fa-chevron-right"></i>';
            toggle.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleTreeNode(itemDiv);
            });
            contentDiv.appendChild(toggle);
        } else {
            const spacer = document.createElement('span');
            spacer.className = 'inline-block w-5';
            contentDiv.appendChild(spacer);
        }
        
        // Icono según el nivel
        const icon = document.createElement('i');
        icon.className = `fas ${getIconForLevel(node.nivel)} mr-2 text-gray-600`;
        contentDiv.appendChild(icon);
        
        // Texto
        const text = document.createElement('span');
        text.className = 'flex-1 truncate';
        text.textContent = `${node.denominacion} ${node.nro_unidad ? '(' + node.nro_unidad + ')' : ''}`;
        text.title = node.denominacion;
        contentDiv.appendChild(text);
        
        // Badge de nivel
        const badge = document.createElement('span');
        badge.className = 'ml-2 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full';
        badge.textContent = `N${node.nivel}`;
        contentDiv.appendChild(badge);
        
        // Click en el item
        contentDiv.addEventListener('click', () => {
            selectEquipo(node.id);
            // Cerrar sidebar en móvil después de seleccionar
            closeMobileSidebar();
        });
        
        itemDiv.appendChild(contentDiv);
        
        // Renderizar hijos
        if (hasChildren) {
            const childrenDiv = document.createElement('div');
            childrenDiv.className = 'tree-children';
            renderTree(node.children, childrenDiv, level + 1);
            itemDiv.appendChild(childrenDiv);
        }
        
        container.appendChild(itemDiv);
    });
}

function toggleTreeNode(itemDiv) {
    const toggle = itemDiv.querySelector('.tree-toggle');
    const children = itemDiv.querySelector('.tree-children');
    
    if (children) {
        children.classList.toggle('expanded');
        toggle.classList.toggle('expanded');
    }
}

function getIconForLevel(nivel) {
    const icons = {
        1: 'fa-building',
        2: 'fa-sitemap',
        3: 'fa-layer-group',
        4: 'fa-cogs',
        5: 'fa-cog',
        6: 'fa-wrench',
        7: 'fa-screwdriver'
    };
    return icons[nivel] || 'fa-circle';
}

// =====================
// SELECCIÓN DE EQUIPO
// =====================
async function selectEquipo(equipoId) {
    currentEquipoId = equipoId;
    
    // Marcar como activo en el árbol
    document.querySelectorAll('.tree-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-equipo-id="${equipoId}"]`)?.classList.add('active');
    
    // Cargar datos completos del equipo
    showLoading();
    try {
        const response = await fetch(`/api/equipo/${equipoId}`);
        const result = await response.json();
        
        if (result.success) {
            // Renderizar vistas
            renderBreadcrumbs(result.data.ancestors);
            renderVisualCanvas(result.data);
            renderDetailsPanel(result.data.equipo);
        } else {
            showError('Error al cargar el equipo: ' + result.error);
        }
    } catch (error) {
        showError('Error de conexión: ' + error.message);
    }
    hideLoading();
}

// =====================
// BREADCRUMBS
// =====================
function renderBreadcrumbs(ancestors) {
    const breadcrumbsContainer = document.getElementById('breadcrumbs');
    breadcrumbsContainer.innerHTML = '<i class="fas fa-home"></i>';
    
    ancestors.forEach((ancestor, index) => {
        // Separador
        const separator = document.createElement('span');
        separator.className = 'text-gray-400';
        separator.textContent = '/';
        breadcrumbsContainer.appendChild(separator);
        
        // Link
        const link = document.createElement('a');
        link.href = '#';
        link.className = 'hover:text-blue-600 transition-colors';
        link.textContent = ancestor.denominacion;
        link.addEventListener('click', (e) => {
            e.preventDefault();
            selectEquipo(ancestor.id);
        });
        
        // El último elemento (actual) no es clickeable
        if (index === ancestors.length - 1) {
            link.className = 'font-semibold text-gray-900';
            link.style.cursor = 'default';
            link.onclick = null;
        }
        
        breadcrumbsContainer.appendChild(link);
    });
}

// =====================
// CANVAS VISUAL
// =====================
function renderVisualCanvas(data) {
    const canvas = document.getElementById('visualCanvas');
    canvas.innerHTML = '';
    
    const container = document.createElement('div');
    container.className = 'w-full';
    
    // Padre (arriba)
    if (data.parent) {
        const parentSection = createNodeSection('Padre', [data.parent], 'bg-blue-50');
        container.appendChild(parentSection);
        
        // Línea conectora
        const connector = document.createElement('div');
        connector.className = 'flex justify-center my-2';
        connector.innerHTML = '<i class="fas fa-arrow-down text-gray-400 text-2xl"></i>';
        container.appendChild(connector);
    }
    
    // Equipo actual (centro)
    const currentSection = createNodeSection('Equipo Actual', [data.equipo], 'bg-green-50 border-2 border-green-500');
    container.appendChild(currentSection);
    
    // Hijos (abajo)
    if (data.children && data.children.length > 0) {
        const connector = document.createElement('div');
        connector.className = 'flex justify-center my-2';
        connector.innerHTML = '<i class="fas fa-arrow-down text-gray-400 text-2xl"></i>';
        container.appendChild(connector);
        
        const childrenSection = createNodeSection('Hijos', data.children, 'bg-purple-50');
        container.appendChild(childrenSection);
    }
    
    canvas.appendChild(container);
}

function createNodeSection(title, nodes, bgClass) {
    const section = document.createElement('div');
    section.className = 'mb-4';
    
    const titleDiv = document.createElement('div');
    titleDiv.className = 'text-sm font-semibold text-gray-600 mb-2 text-center';
    titleDiv.textContent = title;
    section.appendChild(titleDiv);
    
    const nodesContainer = document.createElement('div');
    nodesContainer.className = 'flex flex-wrap justify-center gap-3';
    
    nodes.forEach(node => {
        const card = document.createElement('div');
        card.className = `node-card ${bgClass} p-4 rounded-lg shadow-md cursor-pointer max-w-xs`;
        card.addEventListener('click', () => {
            if (node.id !== currentEquipoId) {
                selectEquipo(node.id);
            }
        });
        
        const icon = document.createElement('div');
        icon.className = 'text-center mb-2';
        icon.innerHTML = `<i class="fas ${getIconForLevel(node.nivel)} text-2xl text-gray-700"></i>`;
        card.appendChild(icon);
        
        const name = document.createElement('div');
        name.className = 'font-semibold text-center text-gray-900 mb-1';
        name.textContent = node.denominacion;
        card.appendChild(name);
        
        if (node.nro_unidad) {
            const code = document.createElement('div');
            code.className = 'text-sm text-center text-gray-600';
            code.textContent = node.nro_unidad;
            card.appendChild(code);
        }
        
        const badge = document.createElement('div');
        badge.className = 'text-center mt-2';
        badge.innerHTML = `<span class="px-2 py-1 bg-white text-gray-700 text-xs rounded-full">Nivel ${node.nivel}</span>`;
        card.appendChild(badge);
        
        nodesContainer.appendChild(card);
    });
    
    section.appendChild(nodesContainer);
    return section;
}

// =====================
// PANEL DE DETALLES
// =====================
function renderDetailsPanel(equipo) {
    const panel = document.getElementById('detailsPanel');
    panel.classList.remove('hidden');
    
    document.getElementById('detailId').textContent = equipo.id || '-';
    document.getElementById('detailNivel').textContent = equipo.nivel || '-';
    document.getElementById('detailDenominacion').textContent = equipo.denominacion || '-';
    document.getElementById('detailDenominacionAdicional').textContent = equipo.denominacion_adicional || '-';
    document.getElementById('detailNroUnidad').textContent = equipo.nro_unidad || '-';
    document.getElementById('detailParentId').textContent = equipo.parent_id || 'Raíz';
}

// =====================
// BÚSQUEDA
// =====================
async function performSearch(query) {
    const resultsContainer = document.getElementById('searchResults');
    
    if (!query || query.length < 2) {
        resultsContainer.classList.add('hidden');
        return;
    }
    
    try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const result = await response.json();
        
        if (result.success) {
            renderSearchResults(result.data);
        }
    } catch (error) {
        console.error('Error en búsqueda:', error);
    }
}

function renderSearchResults(results) {
    const container = document.getElementById('searchResults');
    container.innerHTML = '';
    
    if (results.length === 0) {
        container.innerHTML = '<div class="p-4 text-gray-500 text-center">No se encontraron resultados</div>';
        container.classList.remove('hidden');
        return;
    }
    
    results.forEach(result => {
        const item = document.createElement('div');
        item.className = 'search-result-item p-3 border-b border-gray-100 hover:bg-gray-50';
        
        item.innerHTML = `
            <div class="flex items-center justify-between">
                <div class="flex-1">
                    <div class="font-semibold text-gray-900">${result.denominacion}</div>
                    <div class="text-sm text-gray-600">
                        ${result.nro_unidad ? result.nro_unidad + ' • ' : ''}ID: ${result.id}
                    </div>
                </div>
                <span class="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">N${result.nivel}</span>
            </div>
        `;
        
        item.addEventListener('click', () => {
            selectEquipo(result.id);
            container.classList.add('hidden');
            document.getElementById('searchInput').value = '';
            // Cerrar sidebar en móvil después de seleccionar
            closeMobileSidebar();
        });
        
        container.appendChild(item);
    });
    
    container.classList.remove('hidden');
}

// =====================
// SIDEBAR
// =====================
// Función duplicada eliminada - ya existe versión mejorada arriba

function setupSidebarResize() {
    // Solo habilitar resize en desktop
    if (isMobile) return;
    
    const sidebar = document.getElementById('sidebar');
    const resizeHandle = document.getElementById('resizeHandle');
    
    resizeHandle.addEventListener('mousedown', (e) => {
        isResizing = true;
        resizeHandle.classList.add('active');
        sidebar.classList.add('resizing');
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    });
    
    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        
        // Calcular nuevo ancho (mínimo 200px, máximo 600px)
        const newWidth = Math.min(Math.max(e.clientX, 200), 600);
        sidebarWidth = newWidth;
        sidebar.style.width = `${newWidth}px`;
    });
    
    document.addEventListener('mouseup', () => {
        if (isResizing) {
            isResizing = false;
            resizeHandle.classList.remove('active');
            sidebar.classList.remove('resizing');
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        }
    });
}

// =====================
// UTILIDADES
// =====================
function showLoading() {
    document.getElementById('loadingOverlay').style.display = 'flex';
}

function hideLoading() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

function showError(message) {
    alert(message); // Podrías implementar un toast más elegante
    console.error(message);
}
