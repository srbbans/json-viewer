/**
 * JSON to Mindmap - Interactive Visualization
 * Horizontal mindmap with dynamic layout, smooth animations, and fullscreen mode
 */

class JSONMindmap {
    constructor() {
        // DOM Elements
        this.jsonEditor = document.getElementById('jsonEditor');
        this.mindmapContainer = document.getElementById('mindmapContainer');
        this.nodesContainer = document.getElementById('nodesContainer');
        this.mindmapWrapper = document.getElementById('mindmapWrapper');
        this.nodesWrapper = document.getElementById('nodesWrapper');
        this.previewPanel = document.querySelector('.preview-panel');
        this.appContainer = document.querySelector('.app-container');
        this.emptyState = document.getElementById('emptyState');
        this.editorStatus = document.getElementById('editorStatus');
        this.nodeCountEl = document.getElementById('nodeCount');
        this.viewToggle = document.getElementById('viewToggle');

        // Buttons
        this.formatBtn = document.getElementById('formatBtn');
        this.expandAllBtn = document.getElementById('expandAllBtn');
        this.collapseAllBtn = document.getElementById('collapseAllBtn');
        this.sampleBtn = document.getElementById('sampleBtn');
        this.fullscreenBtn = document.getElementById('fullscreenBtn');
        this.resizer = document.getElementById('resizer');

        // State
        this.nodeCount = 0;
        this.nodesData = [];
        this.currentView = 'mindmap';
        this.isFullscreen = false;
        this.debounceTimer = null;
        this.isResizing = false;

        // Zoom & Pan State
        this.zoomScale = 1.0;
        this.isPanning = false;
        this.startX = 0;
        this.startY = 0;
        this.startScrollLeft = 0;
        this.startScrollTop = 0;

        // Zoom Elements
        this.zoomInBtn = document.getElementById('zoomInBtn');
        this.zoomOutBtn = document.getElementById('zoomOutBtn');
        this.resetZoomBtn = document.getElementById('resetZoomBtn');
        this.zoomLevelEl = document.getElementById('zoomLevel');

        // Sample JSON data
        this.sampleJSON = {
            "Start": {
                "Algorithms & Data Structures": {
                    "Core Concepts": {
                        "Algorithm": "Step-by-step procedure",
                        "Data Structure": "Way of organizing data"
                    },
                    "Algorithm vs. Program": {
                        "Algorithm": "Abstract solution",
                        "Program": "Concrete implementation",
                        "Canonical Algorithm": "Standard form"
                    }
                },
                "Data Structures & ADTs": {
                    "Arrays": "Contiguous memory",
                    "Linked Lists": "Node-based",
                    "Trees": "Hierarchical"
                },
                "Common ADTs": {
                    "Stack": "LIFO",
                    "Queue": "FIFO",
                    "Map": "Key-value pairs"
                }
            }
        };

        this.init();
    }

    init() {
        // Load sample on start
        this.loadSample();

        // Event listeners
        this.jsonEditor.addEventListener('input', () => this.handleEditorChange());
        this.formatBtn.addEventListener('click', () => this.formatJSON());
        this.expandAllBtn.addEventListener('click', () => this.toggleAll(true));
        this.collapseAllBtn.addEventListener('click', () => this.toggleAll(false));
        this.sampleBtn.addEventListener('click', () => this.loadSample());
        this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());

        // Zoom actions
        this.zoomInBtn.addEventListener('click', () => this.zoom(0.1));
        this.zoomOutBtn.addEventListener('click', () => this.zoom(-0.1));
        this.resetZoomBtn.addEventListener('click', () => this.resetZoom());

        // Mouse wheel zoom (Ctrl + Scroll)
        this.mindmapWrapper.addEventListener('wheel', (e) => {
            if (e.ctrlKey) {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -0.1 : 0.1;
                this.zoom(delta);
            }
        }, { passive: false });

        // Panning interaction
        this.initPanning();

        // View toggle
        this.viewToggle.addEventListener('click', (e) => {
            const btn = e.target.closest('.view-btn');
            if (btn) {
                this.switchView(btn.dataset.view);
            }
        });

        // Escape key to exit fullscreen
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isFullscreen) {
                this.toggleFullscreen();
            }
        });

        // Resizer functionality
        this.initResizer();
    }

    initResizer() {
        const editorPanel = document.querySelector('.editor-panel');
        const previewPanel = document.querySelector('.preview-panel');

        this.resizer.addEventListener('mousedown', (e) => {
            this.isResizing = true;
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
        });

        document.addEventListener('mousemove', (e) => {
            if (!this.isResizing) return;

            const containerRect = document.querySelector('.main-content').getBoundingClientRect();
            const percentage = ((e.clientX - containerRect.left) / containerRect.width) * 100;

            if (percentage > 20 && percentage < 80) {
                editorPanel.style.flex = `0 0 ${percentage}%`;
                previewPanel.style.flex = `0 0 ${100 - percentage - 1}%`;
            }
        });

        document.addEventListener('mouseup', () => {
            this.isResizing = false;
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        });
    }

    toggleFullscreen() {
        this.isFullscreen = !this.isFullscreen;

        if (this.isFullscreen) {
            this.previewPanel.classList.add('fullscreen');
            this.appContainer.classList.add('has-fullscreen');
        } else {
            this.previewPanel.classList.remove('fullscreen');
            this.appContainer.classList.remove('has-fullscreen');
        }
    }

    switchView(viewName) {
        if (this.currentView === viewName) return;

        this.currentView = viewName;

        // Update toggle buttons
        this.viewToggle.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === viewName);
        });

        // Update view containers
        document.querySelectorAll('.view-container').forEach(container => {
            container.classList.toggle('active', container.dataset.view === viewName);
        });
    }

    handleEditorChange() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.updateMindmap();
        }, 300);
    }

    updateMindmap() {
        const jsonText = this.jsonEditor.value.trim();

        if (!jsonText) {
            this.showEmptyState();
            this.updateStatus(true);
            return;
        }

        try {
            const data = JSON.parse(jsonText);
            this.updateStatus(true);
            this.renderMindmap(data);
            this.renderNodesView(data);
        } catch (error) {
            this.updateStatus(false, error.message);
        }
    }

    updateStatus(isValid, errorMessage = '') {
        const statusDot = this.editorStatus.querySelector('.status-dot');
        const statusText = this.editorStatus.querySelector('.status-text');

        if (isValid) {
            statusDot.className = 'status-dot valid';
            statusText.textContent = 'Valid JSON';
        } else {
            statusDot.className = 'status-dot invalid';
            statusText.textContent = 'Invalid JSON';
            statusText.title = errorMessage;
        }
    }

    showEmptyState() {
        this.mindmapContainer.innerHTML = '';
        this.mindmapContainer.appendChild(this.createEmptyState('mindmap'));
        this.nodesContainer.innerHTML = '';
        this.nodesContainer.appendChild(this.createEmptyState('nodes'));
        this.updateNodeCount(0);
    }

    createEmptyState(type) {
        const div = document.createElement('div');
        div.className = 'empty-state';

        const icon = type === 'mindmap'
            ? `<circle cx="12" cy="12" r="3"/>
               <path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>
               <path d="M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>`
            : `<rect x="3" y="3" width="7" height="7" rx="1"/>
               <rect x="14" y="3" width="7" height="7" rx="1"/>
               <rect x="3" y="14" width="7" height="7" rx="1"/>
               <rect x="14" y="14" width="7" height="7" rx="1"/>`;

        const message = type === 'mindmap'
            ? 'Enter valid JSON to generate mindmap'
            : 'Enter valid JSON to see nodes data';

        div.innerHTML = `
            <div class="empty-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    ${icon}
                </svg>
            </div>
            <p>${message}</p>
        `;
        return div;
    }

    renderMindmap(data) {
        this.nodeCount = 0;
        this.mindmapContainer.innerHTML = '';

        const tree = document.createElement('div');
        tree.className = 'mindmap-tree fade-in';

        // Create root node
        const rootNode = this.createNode('root', data, true);
        tree.appendChild(rootNode);

        this.mindmapContainer.appendChild(tree);
        this.updateNodeCount(this.nodeCount);

        // Auto-expand first two levels with staggered timing
        requestAnimationFrame(() => {
            this.autoExpandLevels(tree, 2);
        });
    }

    autoExpandLevels(container, levels, delay = 0) {
        if (levels <= 0) return;

        const children = container.querySelectorAll(':scope > .mindmap-node > .node-children');
        children.forEach((child, index) => {
            setTimeout(() => {
                child.classList.add('expanded');
                const toggle = child.previousElementSibling?.querySelector('.node-toggle');
                if (toggle) toggle.innerHTML = '‹';

                if (levels > 1) {
                    this.autoExpandLevels(child, levels - 1, 100);
                }
            }, delay + (index * 80));
        });
    }

    createNode(key, value, isRoot = false, isArrayItem = false) {
        this.nodeCount++;

        const node = document.createElement('div');
        node.className = 'mindmap-node';

        const content = document.createElement('div');
        content.className = 'node-content' + (isArrayItem ? ' array-item' : '');

        const valueType = this.getValueType(value);
        const hasChildren = valueType === 'object' || valueType === 'array';

        // Mark leaf nodes
        if (!hasChildren) {
            content.classList.add('leaf-node');
        }

        // Key label
        const keySpan = document.createElement('span');
        keySpan.className = 'node-key';
        keySpan.textContent = isArrayItem ? `[${key}]` : key;
        content.appendChild(keySpan);

        // Value for leaf nodes
        if (!hasChildren) {
            const separator = document.createElement('span');
            separator.className = 'node-separator';
            separator.textContent = ':';
            content.appendChild(separator);

            const valueSpan = document.createElement('span');
            valueSpan.className = `node-value ${valueType}`;
            valueSpan.textContent = this.formatValue(value, valueType);
            valueSpan.title = String(value);
            content.appendChild(valueSpan);
        }

        // Toggle indicator for expandable nodes
        if (hasChildren) {
            content.classList.add('expandable');

            const toggle = document.createElement('span');
            toggle.className = 'node-toggle';
            toggle.innerHTML = '›';
            content.appendChild(toggle);
        }

        node.appendChild(content);

        // Children
        if (hasChildren) {
            const childrenContainer = document.createElement('div');
            childrenContainer.className = 'node-children';

            // Count children for connector styling
            const childCount = valueType === 'array' ? value.length : Object.keys(value).length;
            if (childCount > 1) {
                childrenContainer.classList.add('has-multiple');
            }

            if (valueType === 'array') {
                value.forEach((item, index) => {
                    childrenContainer.appendChild(this.createNode(index, item, false, true));
                });
            } else {
                Object.entries(value).forEach(([k, v]) => {
                    childrenContainer.appendChild(this.createNode(k, v));
                });
            }

            node.appendChild(childrenContainer);

            // Click handler for expand/collapse with smooth animation
            content.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleNode(content, childrenContainer);
            });
        }

        return node;
    }

    toggleNode(content, childrenContainer) {
        const toggle = content.querySelector('.node-toggle');
        const isExpanded = childrenContainer.classList.contains('expanded');

        if (isExpanded) {
            // Collapse with smooth animation
            childrenContainer.classList.add('collapsing');
            childrenContainer.classList.remove('expanded');
            if (toggle) {
                toggle.innerHTML = '›';
                toggle.style.transform = 'rotate(0deg)';
            }

            // Clean up after animation
            setTimeout(() => {
                childrenContainer.classList.remove('collapsing');
            }, 500);
        } else {
            // Expand with smooth animation
            childrenContainer.classList.remove('collapsing');
            childrenContainer.classList.add('expanded');
            if (toggle) {
                toggle.innerHTML = '‹';
            }
        }
    }

    toggleAll(expand) {
        const allChildren = this.mindmapContainer.querySelectorAll('.node-children');
        const allToggles = this.mindmapContainer.querySelectorAll('.node-toggle');

        // Use requestAnimationFrame for smoother batch updates
        let index = 0;
        const processNext = () => {
            if (index >= allChildren.length) return;

            const container = allChildren[index];
            const toggle = allToggles[index];

            if (expand) {
                container.classList.remove('collapsing');
                container.classList.add('expanded');
                if (toggle) toggle.innerHTML = '‹';
            } else {
                container.classList.add('collapsing');
                container.classList.remove('expanded');
                if (toggle) toggle.innerHTML = '›';

                setTimeout(() => {
                    container.classList.remove('collapsing');
                }, 500);
            }

            index++;

            // Stagger with smooth timing
            setTimeout(() => {
                requestAnimationFrame(processNext);
            }, 40);
        };

        requestAnimationFrame(processNext);
    }

    // =============================================
    // Nodes/Data View
    // =============================================

    renderNodesView(data) {
        this.nodesData = [];
        this.collectNodes(data, '', null, 0);

        this.nodesContainer.innerHTML = '';

        if (this.nodesData.length === 0) {
            this.nodesContainer.appendChild(this.createEmptyState('nodes'));
            return;
        }

        const table = document.createElement('table');
        table.className = 'nodes-table fade-in';

        table.innerHTML = `
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Path</th>
                    <th>Parent</th>
                    <th>Type</th>
                    <th>Value</th>
                    <th>Children</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector('tbody');

        this.nodesData.forEach(node => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><span class="node-id">${node.id}</span></td>
                <td><span class="node-path">${node.path || 'root'}</span></td>
                <td><span class="parent-id ${node.parentId === null ? 'root' : ''}">${node.parentId === null ? '—' : node.parentId}</span></td>
                <td><span class="type-badge ${node.type}">${node.type}</span></td>
                <td><span class="value-cell ${node.type}">${this.formatNodeValue(node.value, node.type)}</span></td>
                <td>${node.childrenCount > 0 ? `<span class="children-count">${node.childrenCount}</span>` : '—'}</td>
            `;
            tbody.appendChild(row);
        });

        this.nodesContainer.appendChild(table);
    }

    collectNodes(value, path, parentId, depth) {
        const nodeId = this.nodesData.length;
        const type = this.getValueType(value);

        let childrenCount = 0;
        if (type === 'object') {
            childrenCount = Object.keys(value).length;
        } else if (type === 'array') {
            childrenCount = value.length;
        }

        this.nodesData.push({
            id: nodeId,
            path: path,
            parentId: parentId,
            type: type,
            value: value,
            depth: depth,
            childrenCount: childrenCount
        });

        if (type === 'object') {
            Object.entries(value).forEach(([key, val]) => {
                const childPath = path ? `${path}.${key}` : key;
                this.collectNodes(val, childPath, nodeId, depth + 1);
            });
        } else if (type === 'array') {
            value.forEach((item, index) => {
                const childPath = path ? `${path}[${index}]` : `[${index}]`;
                this.collectNodes(item, childPath, nodeId, depth + 1);
            });
        }
    }

    formatNodeValue(value, type) {
        switch (type) {
            case 'string':
                const strVal = value.length > 30 ? value.substring(0, 30) + '...' : value;
                return `"${strVal}"`;
            case 'number':
                return String(value);
            case 'boolean':
                return value ? 'true' : 'false';
            case 'null':
                return 'null';
            case 'object':
                return `{...}`;
            case 'array':
                return `[${value.length} items]`;
            default:
                return String(value);
        }
    }

    getValueType(value) {
        if (value === null) return 'null';
        if (Array.isArray(value)) return 'array';
        return typeof value;
    }

    formatValue(value, type) {
        switch (type) {
            case 'string':
                return value.length > 25 ? value.substring(0, 25) + '...' : value;
            case 'null':
                return 'null';
            case 'boolean':
                return value ? 'true' : 'false';
            default:
                return String(value);
        }
    }

    formatJSON() {
        try {
            const data = JSON.parse(this.jsonEditor.value);
            this.jsonEditor.value = JSON.stringify(data, null, 2);
            this.updateMindmap();
        } catch (error) {
            // Already invalid
        }
    }

    loadSample() {
        this.jsonEditor.value = JSON.stringify(this.sampleJSON, null, 2);
        this.updateMindmap();
    }

    updateNodeCount(count) {
        this.nodeCountEl.textContent = `${count} node${count !== 1 ? 's' : ''}`;
    }

    // =============================================
    // Zoom & Pan Logic
    // =============================================

    zoom(delta) {
        const newScale = Math.min(Math.max(0.2, this.zoomScale + delta), 3.0);
        if (newScale === this.zoomScale) return;

        this.zoomScale = newScale;
        this.applyZoom();
    }

    resetZoom() {
        this.zoomScale = 1.0;
        this.applyZoom();
        // Reset scroll position too
        this.mindmapWrapper.scrollLeft = 0;
        this.mindmapWrapper.scrollTop = 0;
    }

    applyZoom() {
        this.mindmapContainer.style.transform = `scale(${this.zoomScale})`;
        this.zoomLevelEl.textContent = `${Math.round(this.zoomScale * 100)}%`;

        // Update cursor based on zoom
        if (this.zoomScale > 1.0) {
            this.mindmapWrapper.style.cursor = 'grab';
        }
    }

    initPanning() {
        this.mindmapWrapper.addEventListener('mousedown', (e) => {
            // Only pan if we're in mindmap view and not clicking a node or toggle
            if (this.currentView !== 'mindmap' || e.target.closest('.node-content')) return;

            this.isPanning = true;
            this.mindmapWrapper.classList.add('panning');
            this.startX = e.pageX - this.mindmapWrapper.offsetLeft;
            this.startY = e.pageY - this.mindmapWrapper.offsetTop;
            this.startScrollLeft = this.mindmapWrapper.scrollLeft;
            this.startScrollTop = this.mindmapWrapper.scrollTop;
        });

        document.addEventListener('mousemove', (e) => {
            if (!this.isPanning) return;
            e.preventDefault();

            const x = e.pageX - this.mindmapWrapper.offsetLeft;
            const y = e.pageY - this.mindmapWrapper.offsetTop;
            const walkX = (x - this.startX) * 1.5; // Drag speed
            const walkY = (y - this.startY) * 1.5;

            this.mindmapWrapper.scrollLeft = this.startScrollLeft - walkX;
            this.mindmapWrapper.scrollTop = this.startScrollTop - walkY;
        });

        document.addEventListener('mouseup', () => {
            this.isPanning = false;
            this.mindmapWrapper.classList.remove('panning');
        });
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    new JSONMindmap();
});
