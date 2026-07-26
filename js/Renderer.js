export class Renderer {
    constructor(canvasId, graph) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.graph = graph;
        this.nodeRadius = 22;
        this.isDragging = false;
        this.draggedNode = null;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;
        this.isEdgeMode = false;
        this.edgeStartNode = null;
        this.isRemoveMode = false;
        this.isDeleteMode = false;
        
        this.animationState = {
            visited: [],
            frontier: [],
            currentNode: null,
            path: [],
            explored: 0
        };

        this.setupEventListeners();
    }

    setupEventListeners() {
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('contextmenu', (e) => this.onRightClick(e));
    }

    getCanvasCoords(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        return { x: x, y: y };
    }

    findNodeAt(x, y) {
        for (const [id, node] of this.graph.nodes) {
            const dx = node.x - x;
            const dy = node.y - y;
            if (Math.sqrt(dx * dx + dy * dy) < this.nodeRadius) {
                return id;
            }
        }
        return null;
    }

    findEdgeAt(x, y) {
        const threshold = 10;
        for (const [from, neighbors] of this.graph.edges) {
            const fromNode = this.graph.getNode(from);
            if (!fromNode) continue;
            
            for (const to of neighbors) {
                const toNode = this.graph.getNode(to);
                if (!toNode) continue;
                
                const dist = this.distanceToSegment(x, y, fromNode.x, fromNode.y, toNode.x, toNode.y);
                if (dist < threshold) {
                    return { from: from, to: to };
                }
            }
        }
        return null;
    }

    distanceToSegment(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenSq = dx * dx + dy * dy;
        
        if (lenSq === 0) {
            return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
        }
        
        let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        
        const nearX = x1 + t * dx;
        const nearY = y1 + t * dy;
        
        return Math.sqrt((px - nearX) * (px - nearX) + (py - nearY) * (py - nearY));
    }

    onMouseDown(e) {
        const { x, y } = this.getCanvasCoords(e);
        
        // Handle DELETE mode - highest priority
        if (this.isDeleteMode) {
            const node = this.findNodeAt(x, y);
            console.log('Delete mode - node found:', node);
            
            if (node) {
                const nodeLabel = node;
                const isStart = this.graph.startNode === node;
                const isGoal = this.graph.goalNode === node;
                
                console.log('Deleting node:', nodeLabel);
                console.log('Graph nodes BEFORE delete:', Array.from(this.graph.nodes.keys()));
                console.log('Graph edges BEFORE delete:', Array.from(this.graph.edges.entries()));
                
                if (this.graph.removeNode(node)) {
                    console.log('Node removed from graph successfully');
                    console.log('Graph nodes AFTER delete:', Array.from(this.graph.nodes.keys()));
                    console.log('Graph edges AFTER delete:', Array.from(this.graph.edges.entries()));
                    
                    // Reset animation state completely
                    this.animationState = {
                        visited: [],
                        frontier: [],
                        currentNode: null,
                        path: [],
                        explored: 0
                    };
                    
                    // Draw the canvas
                    this.draw();
                    
                    // Build message
                    let message = 'Node ' + nodeLabel + ' deleted';
                    if (isStart) message += ' (was START)';
                    if (isGoal) message += ' (was GOAL)';
                    document.getElementById('infoPanel').innerHTML = message;
                    
                    // Update controller
                    if (window.controller && typeof window.controller.cleanupDeletedNode === 'function') {
                        window.controller.cleanupDeletedNode(node);
                    }
                }
            } else {
                document.getElementById('infoPanel').innerHTML = 
                    'Click on a node to delete it';
            }
            return;
        }
        
        // Handle REMOVE mode
        if (this.isRemoveMode) {
            const edge = this.findEdgeAt(x, y);
            if (edge) {
                if (this.graph.removeEdge(edge.from, edge.to)) {
                    this.draw();
                    document.getElementById('infoPanel').innerHTML = 
                        'Edge removed between ' + edge.from + ' and ' + edge.to;
                }
            } else {
                document.getElementById('infoPanel').innerHTML = 
                    'Click on an edge to remove it';
            }
            return;
        }

        const node = this.findNodeAt(x, y);

        if (e.button === 0) {
            if (this.isEdgeMode) {
                if (node) {
                    if (!this.edgeStartNode) {
                        this.edgeStartNode = node;
                        this.canvas.style.cursor = 'pointer';
                        document.getElementById('infoPanel').innerHTML = 
                            'Click another node to connect to ' + node;
                    } else {
                        if (this.edgeStartNode !== node) {
                            const weight = prompt('Enter edge weight (default: 1):', '1');
                            const w = parseFloat(weight) || 1;
                            if (this.graph.addEdge(this.edgeStartNode, node, w)) {
                                this.draw();
                                document.getElementById('infoPanel').innerHTML = 
                                    'Edge created between ' + this.edgeStartNode + ' and ' + node + ' (weight: ' + w + ')';
                            }
                        } else {
                            document.getElementById('infoPanel').innerHTML = 
                                'Cannot connect a node to itself';
                        }
                        this.edgeStartNode = null;
                        this.canvas.style.cursor = 'crosshair';
                    }
                }
            } else {
                if (node) {
                    this.isDragging = true;
                    this.draggedNode = node;
                    const nodeData = this.graph.getNode(node);
                    this.dragOffsetX = x - nodeData.x;
                    this.dragOffsetY = y - nodeData.y;
                } else {
                    const id = this.graph.getNextNodeId();
                    if (id) {
                        this.graph.addNode(id, x, y);
                        this.draw();
                        document.getElementById('infoPanel').innerHTML = 'Added node ' + id;
                    }
                }
            }
        }
    }

    onMouseMove(e) {
        const { x, y } = this.getCanvasCoords(e);
        
        if (this.isDragging && this.draggedNode) {
            const nodeData = this.graph.getNode(this.draggedNode);
            if (nodeData) {
                nodeData.x = x - this.dragOffsetX;
                nodeData.y = y - this.dragOffsetY;
                this.draw();
            }
        }
    }

    onMouseUp(e) {
        if (this.isDragging && this.draggedNode) {
            this.isDragging = false;
            this.draggedNode = null;
        }
    }

    onRightClick(e) {
        e.preventDefault();
        const { x, y } = this.getCanvasCoords(e);
        const node = this.findNodeAt(x, y);
        
        if (node) {
            if (this.graph.startNode === node) {
                this.graph.setGoalNode(node);
                document.getElementById('infoPanel').innerHTML = node + ' set as Goal';
                document.getElementById('goalNode').value = node;
            } else {
                this.graph.setStartNode(node);
                document.getElementById('infoPanel').innerHTML = node + ' set as Start';
                document.getElementById('startNode').value = node;
            }
            this.draw();
        }
    }

    toggleEdgeMode() {
        // If delete mode is active, turn it off first
        if (this.isDeleteMode) {
            this.isDeleteMode = false;
            const deleteBtn = document.getElementById('deleteNodeBtn');
            deleteBtn.style.background = '';
            deleteBtn.style.color = '';
            deleteBtn.textContent = 'Delete Node';
        }
        
        // If remove mode is active, turn it off first
        if (this.isRemoveMode) {
            this.isRemoveMode = false;
            const removeBtn = document.getElementById('removeEdgeBtn');
            removeBtn.style.background = '';
            removeBtn.style.color = '';
            removeBtn.textContent = 'Remove Edge';
        }
        
        // Toggle edge mode
        this.isEdgeMode = !this.isEdgeMode;
        this.edgeStartNode = null;
        const btn = document.getElementById('edgeModeBtn');
        
        if (this.isEdgeMode) {
            btn.style.background = '#2c3e50';
            btn.style.color = '#ffffff';
            btn.textContent = 'Exit Edge Mode';
            this.canvas.style.cursor = 'crosshair';
            document.getElementById('infoPanel').innerHTML = 
                'Edge Mode: Click a node, then click another node to create an edge';
        } else {
            btn.style.background = '';
            btn.style.color = '';
            btn.textContent = 'Edge Mode';
            this.canvas.style.cursor = 'default';
            document.getElementById('infoPanel').innerHTML = 
                'Click to add nodes, drag to move them. Right-click to set start/goal.';
        }
    }

    toggleRemoveMode() {
        // If delete mode is active, turn it off first
        if (this.isDeleteMode) {
            this.isDeleteMode = false;
            const deleteBtn = document.getElementById('deleteNodeBtn');
            deleteBtn.style.background = '';
            deleteBtn.style.color = '';
            deleteBtn.textContent = 'Delete Node';
        }
        
        // If edge mode is active, turn it off first
        if (this.isEdgeMode) {
            this.isEdgeMode = false;
            this.edgeStartNode = null;
            const edgeBtn = document.getElementById('edgeModeBtn');
            edgeBtn.style.background = '';
            edgeBtn.style.color = '';
            edgeBtn.textContent = 'Edge Mode';
        }
        
        // Toggle remove mode
        this.isRemoveMode = !this.isRemoveMode;
        const btn = document.getElementById('removeEdgeBtn');
        
        if (this.isRemoveMode) {
            btn.style.background = '#e74c3c';
            btn.style.color = '#ffffff';
            btn.textContent = 'Exit Remove Mode';
            this.canvas.style.cursor = 'pointer';
            document.getElementById('infoPanel').innerHTML = 
                'Remove Mode: Click on an edge to delete it';
        } else {
            btn.style.background = '';
            btn.style.color = '';
            btn.textContent = 'Remove Edge';
            this.canvas.style.cursor = 'default';
            document.getElementById('infoPanel').innerHTML = 
                'Click to add nodes, drag to move them. Right-click to set start/goal.';
        }
    }

    toggleDeleteMode() {
        // If edge mode is active, turn it off first
        if (this.isEdgeMode) {
            this.isEdgeMode = false;
            this.edgeStartNode = null;
            const edgeBtn = document.getElementById('edgeModeBtn');
            edgeBtn.style.background = '';
            edgeBtn.style.color = '';
            edgeBtn.textContent = 'Edge Mode';
        }
        
        // If remove mode is active, turn it off first
        if (this.isRemoveMode) {
            this.isRemoveMode = false;
            const removeBtn = document.getElementById('removeEdgeBtn');
            removeBtn.style.background = '';
            removeBtn.style.color = '';
            removeBtn.textContent = 'Remove Edge';
        }
        
        // Toggle delete mode
        this.isDeleteMode = !this.isDeleteMode;
        const btn = document.getElementById('deleteNodeBtn');
        
        if (this.isDeleteMode) {
            btn.style.background = '#e74c3c';
            btn.style.color = '#ffffff';
            btn.textContent = 'Exit Delete Mode';
            this.canvas.style.cursor = 'pointer';
            document.getElementById('infoPanel').innerHTML = 
                'Delete Mode: Click on a node to delete it';
        } else {
            btn.style.background = '';
            btn.style.color = '';
            btn.textContent = 'Delete Node';
            this.canvas.style.cursor = 'default';
            document.getElementById('infoPanel').innerHTML = 
                'Click to add nodes, drag to move them. Right-click to set start/goal.';
        }
    }

    draw() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        this.drawGrid();
        this.drawEdges();
        this.drawNodes();

        if (this.isEdgeMode && this.edgeStartNode) {
            const startNode = this.graph.getNode(this.edgeStartNode);
            if (startNode) {
                ctx.beginPath();
                ctx.arc(startNode.x, startNode.y, this.nodeRadius + 5, 0, 2 * Math.PI);
                ctx.strokeStyle = '#2c3e50';
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }
    }

    drawGrid() {
        const ctx = this.ctx;
        ctx.strokeStyle = '#f0f0f0';
        ctx.lineWidth = 1;
        for (let x = 0; x < this.canvas.width; x += 50) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y < this.canvas.height; y += 50) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.canvas.width, y);
            ctx.stroke();
        }
    }

    drawEdges() {
        const ctx = this.ctx;
        const drawn = new Set();
        
        for (const [from, neighbors] of this.graph.edges) {
            const fromNode = this.graph.getNode(from);
            if (!fromNode) continue;
            
            for (const to of neighbors) {
                const key = [from, to].sort().join('-');
                if (!drawn.has(key)) {
                    drawn.add(key);
                    const toNode = this.graph.getNode(to);
                    if (!toNode) continue;
                    
                    const isPathEdge = this.isPathEdge(from, to);
                    
                    ctx.beginPath();
                    ctx.moveTo(fromNode.x, fromNode.y);
                    ctx.lineTo(toNode.x, toNode.y);
                    ctx.strokeStyle = isPathEdge ? '#FFD700' : '#999';
                    ctx.lineWidth = isPathEdge ? 4 : 2;
                    ctx.stroke();

                    const weight = this.graph.getWeight(from, to);
                    const midX = (fromNode.x + toNode.x) / 2;
                    const midY = (fromNode.y + toNode.y) / 2;
                    
                    ctx.beginPath();
                    ctx.arc(midX, midY - 15, 10, 0, 2 * Math.PI);
                    ctx.fillStyle = '#ffffff';
                    ctx.fill();
                    ctx.strokeStyle = '#999';
                    ctx.lineWidth = 1;
                    ctx.stroke();
                    
                    ctx.fillStyle = '#333';
                    ctx.font = '11px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(weight, midX, midY - 15);
                }
            }
        }
    }

    isPathEdge(from, to) {
        const path = this.animationState.path || [];
        for (let i = 0; i < path.length - 1; i++) {
            if ((path[i] === from && path[i + 1] === to) || 
                (path[i] === to && path[i + 1] === from)) {
                return true;
            }
        }
        return false;
    }

    drawNodes() {
        const ctx = this.ctx;
        const visited = new Set(this.animationState.visited || []);
        const frontier = new Set(this.animationState.frontier || []);
        const path = new Set(this.animationState.path || []);
        const currentNode = this.animationState.currentNode;

        for (const [id, node] of this.graph.nodes) {
            let color = '#ffffff';
            let borderColor = '#333';
            let borderWidth = 2;

            if (id === currentNode) {
                color = '#FF6B6B';
                borderWidth = 4;
            } else if (path.has(id)) {
                color = '#FFD700';
                borderWidth = 3;
            } else if (visited.has(id)) {
                color = '#4ECDC4';
            } else if (frontier.has(id)) {
                color = '#FFE66D';
            }

            if (node.isStart) {
                borderColor = '#2196F3';
                borderWidth = 4;
            }
            if (node.isGoal) {
                borderColor = '#F44336';
                borderWidth = 4;
            }

            ctx.shadowColor = 'rgba(0,0,0,0.08)';
            ctx.shadowBlur = 8;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 2;

            ctx.beginPath();
            ctx.arc(node.x, node.y, this.nodeRadius, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = borderColor;
            ctx.lineWidth = borderWidth;
            ctx.stroke();

            ctx.shadowBlur = 0;

            ctx.fillStyle = '#333';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(node.label, node.x, node.y);

            if (node.isStart) {
                ctx.fillStyle = '#2196F3';
                ctx.font = '10px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';
                ctx.fillText('START', node.x, node.y - this.nodeRadius - 5);
            }
            if (node.isGoal) {
                ctx.fillStyle = '#F44336';
                ctx.font = '10px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';
                ctx.fillText('GOAL', node.x, node.y - this.nodeRadius - 5);
            }
        }
    }

    update(step) {
        if (!step) return;
        this.animationState.visited = step.visited || [];
        this.animationState.frontier = step.frontier || [];
        this.animationState.currentNode = step.node || null;
        this.animationState.path = step.path || [];
        this.animationState.explored = step.explored || this.animationState.explored;
        this.draw();
    }

    reset() {
        this.animationState = {
            visited: [],
            frontier: [],
            currentNode: null,
            path: [],
            explored: 0
        };
        this.draw();
    }
}