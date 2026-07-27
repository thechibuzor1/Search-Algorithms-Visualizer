import { 
    bfsStepByStep, 
    dfsStepByStep, 
    dlsStepByStep, 
    idsStepByStep, 
    ucsStepByStep 
} from './algorithms.js';

export class Controller {
    constructor(graph, renderer) {
        console.log('Controller constructor called');
        this.graph = graph;
        this.renderer = renderer;
        this.generator = null;
        this.intervalId = null;
        this.isRunning = false;
        this.isPaused = false;
        this.delay = 500;
        this.currentStep = null;
        this.currentAlgorithm = 'bfs';
        this.explorationOrder = [];

        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.speedSlider = document.getElementById('speedSlider');
        this.speedLabel = document.getElementById('speedLabel');
        this.algorithmSelect = document.getElementById('algorithmSelect');
        this.startNodeInput = document.getElementById('startNode');
        this.goalNodeInput = document.getElementById('goalNode');
        this.depthLimitInput = document.getElementById('depthLimit');
        this.infoPanel = document.getElementById('infoPanel');
        this.nodesExplored = document.getElementById('nodesExplored');
        this.pathLength = document.getElementById('pathLength');
        this.pathCost = document.getElementById('pathCost');
        this.explorationList = document.getElementById('explorationList');
        this.explorationCount = document.getElementById('explorationCount');

        console.log('Info panel element:', this.infoPanel);
        console.log('Info panel HTML:', this.infoPanel ? this.infoPanel.innerHTML : 'null');

        this.setupEventListeners();
        console.log('Controller setup complete');
    }

    setupEventListeners() {
        console.log('Setting up event listeners');
        this.startBtn.addEventListener('click', () => {
            console.log('Start button clicked');
            this.start();
        });
        this.pauseBtn.addEventListener('click', () => {
            console.log('Pause button clicked');
            this.togglePause();
        });
        this.resetBtn.addEventListener('click', () => {
            console.log('Reset button clicked');
            this.reset();
        });

        this.speedSlider.addEventListener('input', (e) => {
            this.delay = parseInt(e.target.value);
            this.updateSpeedLabel();
            if (this.isRunning && !this.isPaused) {
                this.restartInterval();
            }
        });

        this.algorithmSelect.addEventListener('change', () => {
            console.log('Algorithm changed to:', this.algorithmSelect.value);
            this.currentAlgorithm = this.algorithmSelect.value;
            this.toggleDepthLimit();
            this.updateAlgorithmNote();
            this.reset();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === ' ' || e.key === 'Space') {
                e.preventDefault();
                console.log('Space key pressed');
                this.togglePause();
            }
            if (e.key === 'r' || e.key === 'R') {
                console.log('R key pressed');
                this.reset();
            }
        });

        this.toggleDepthLimit();
        this.updateSpeedLabel();
        this.updateAlgorithmNote();
    }

    toggleDepthLimit() {
        const algo = this.algorithmSelect.value;
        const group = document.getElementById('depthLimitGroup');
        if (algo === 'dls' || algo === 'ids') {
            group.style.display = 'block';
        } else {
            group.style.display = 'none';
        }
    }

   updateAlgorithmNote() {
        const algo = this.algorithmSelect.value;
        const note = document.getElementById('algorithmNote');
        
        const explanations = {
            'bfs': {
                title: 'Breadth-First Search (BFS)',
                type: 'unweighted',
                description: 'Explores all nodes at the present depth level before moving on to nodes at the next depth level.',
                details: [
                    'Uses a queue (FIFO) to track nodes to explore',
                    'Guarantees the shortest path in terms of number of edges',
                    'Complete: finds a solution if one exists',
                    'Optimal: finds the shortest path (in unweighted graphs)',
                    'Time complexity: O(b^d) where b = branching factor, d = depth of solution'
                ]
            },
            'dfs': {
                title: 'Depth-First Search (DFS)',
                type: 'unweighted',
                description: 'Explores as far as possible along each branch before backtracking.',
                details: [
                    'Uses a stack (LIFO) to track nodes to explore',
                    'Not guaranteed to find the shortest path',
                    'Complete: finds a solution if one exists (in finite graphs)',
                    'Not optimal (may find a longer path)',
                    'Time complexity: O(b^m) where m = maximum depth of the tree'
                ]
            },
            'dls': {
                title: 'Depth-Limited Search (DLS)',
                type: 'unweighted',
                description: 'DFS with a predetermined depth limit to avoid infinite paths.',
                details: [
                    'DFS with a maximum depth cutoff',
                    'Prevents infinite loops in graphs with cycles',
                    'Not complete if solution is deeper than the limit',
                    'Not optimal (may find a longer path)',
                    'Time complexity: O(b^l) where l = depth limit'
                ]
            },
            'ids': {
                title: 'Iterative Deepening Search (IDS)',
                type: 'unweighted',
                description: 'Repeatedly applies DLS with increasing depth limits until a solution is found.',
                details: [
                    'Combines the benefits of BFS and DFS',
                    'Uses DLS with increasing limits: 0, 1, 2, 3, ...',
                    'Complete: finds a solution if one exists',
                    'Optimal: finds the shortest path (in unweighted graphs)',
                    'Time complexity: O(b^d) where d = depth of solution',
                    'Space complexity: O(bd) - much better than BFS'
                ]
            },
            'ucs': {
                title: 'Uniform Cost Search (UCS)',
                type: 'weighted',
                description: 'Expands the node with the lowest path cost, considering edge weights.',
                details: [
                    'Uses a priority queue ordered by path cost',
                    'Complete: finds a solution if one exists (with non-negative edge weights)',
                    'Optimal: finds the path with minimum total cost',
                    'Time complexity: O(b^(1 + C*/ε)) where C* = optimal cost, ε = minimum edge cost',
                    'Space complexity: O(b^(1 + C*/ε))'
                ]
            }
        };
        
        const algoInfo = explanations[algo];
        const isWeighted = algo === 'ucs';
        
        let html = `
            <div class="algorithm-title"><strong>${algoInfo.title}</strong></div>
            <div class="algorithm-description">${algoInfo.description}</div>
            <div class="algorithm-type">
                <span class="type-badge ${isWeighted ? 'weighted' : 'unweighted'}">
                    ${isWeighted ? 'Weighted' : 'Unweighted'} Edges
                </span>
            </div>
            <ul class="algorithm-details">
        `;
        
        algoInfo.details.forEach(detail => {
            html += `<li>${detail}</li>`;
        });
        
        html += `</ul>`;
        
        if (isWeighted) {
            html += `
                <div class="algorithm-note-weight">
                    <strong>Note:</strong> UCS uses <strong class="weighted">weighted</strong> edges. 
                    Path cost is the sum of edge weights. Edge weights are shown on the graph.
                </div>
            `;
        } else {
            html += `
                <div class="algorithm-note-weight">
                    <strong>Note:</strong> ${algoInfo.title} uses <strong class="unweighted">unweighted</strong> edges. 
                    All edges have cost 1. Path cost = path length.
                </div>
            `;
        }
        
        note.innerHTML = html;
    }

    updateSpeedLabel() {
        const speed = this.delay;
        if (speed >= 800) this.speedLabel.textContent = 'Slow';
        else if (speed >= 400) this.speedLabel.textContent = 'Medium';
        else if (speed >= 200) this.speedLabel.textContent = 'Fast';
        else this.speedLabel.textContent = 'Very Fast';
    }

    start() {
        console.log('start() called');
        if (this.isRunning && !this.isPaused) {
            console.log('Already running');
            return;
        }
        if (this.isRunning && this.isPaused) {
            console.log('Resuming from pause');
            this.isPaused = false;
            this.startInterval();
            this.updateButtons();
            return;
        }

        const startNode = this.startNodeInput.value.trim().toUpperCase();
        const goalNode = this.goalNodeInput.value.trim().toUpperCase();
        console.log('Start node:', startNode, 'Goal node:', goalNode);
        
        if (!this.graph.nodes.has(startNode)) {
            console.log('Start node does not exist');
            this.updateInfo('Start node ' + startNode + ' does not exist!', 'error');
            return;
        }
        if (!this.graph.nodes.has(goalNode)) {
            console.log('Goal node does not exist');
            this.updateInfo('Goal node ' + goalNode + ' does not exist!', 'error');
            return;
        }

        // Reset exploration order for new search
        this.explorationOrder = [];
        this.updateExplorationDisplay();

        this.graph.setStartNode(startNode);
        this.graph.setGoalNode(goalNode);
        this.renderer.draw();

        const algo = this.algorithmSelect.value;
        const limit = parseInt(this.depthLimitInput.value) || 3;
        this.currentAlgorithm = algo;

        console.log('Algorithm:', algo, 'Limit:', limit);

        try {
            switch(algo) {
                case 'bfs':
                    this.generator = bfsStepByStep(this.graph, startNode, goalNode);
                    break;
                case 'dfs':
                    this.generator = dfsStepByStep(this.graph, startNode, goalNode);
                    break;
                case 'dls':
                    this.generator = dlsStepByStep(this.graph, startNode, goalNode, limit);
                    break;
                case 'ids':
                    this.generator = idsStepByStep(this.graph, startNode, goalNode);
                    break;
                case 'ucs':
                    this.generator = ucsStepByStep(this.graph, startNode, goalNode);
                    break;
                default:
                    this.updateInfo('Unknown algorithm!', 'error');
                    return;
            }
            console.log('Generator created successfully');
        } catch (error) {
            console.error('Error creating generator:', error);
            this.updateInfo('Error: ' + error.message, 'error');
            return;
        }

        this.isRunning = true;
        this.isPaused = false;
        
        this.setControlsEnabled(false);
        this.updateButtons();
        this.startInterval();
        this.updateInfo('Running ' + this.algorithmSelect.options[this.algorithmSelect.selectedIndex].text, 'info');
    }

    startInterval() {
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = setInterval(() => {
            this.nextStep();
        }, this.delay);
        console.log('Interval started with delay:', this.delay);
    }

    restartInterval() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            if (this.isRunning && !this.isPaused) {
                this.startInterval();
            }
        }
    }

    nextStep() {
        if (!this.generator) {
            console.log('No generator');
            return;
        }
        
        const result = this.generator.next();
        this.currentStep = result.value;
        console.log('Next step:', result.done ? 'done' : 'step', result.value);

        // Handle the step if it has a type
        if (result.value && result.value.type) {
            console.log('Processing step type:', result.value.type);
            
            // Handle failure immediately when it's yielded
            if (result.value.type === 'failure') {
                console.log('FAILURE detected in step!');
                this.stop();
                this.handleResult(result.value);
                return;
            }
            
            // Handle goal immediately when it's yielded
            if (result.value.type === 'goal') {
                console.log('GOAL detected in step!');
                this.stop();
                this.handleResult(result.value);
                return;
            }
            
            // Handle visit steps normally
            if (result.value.type === 'visit' && result.value.node) {
                if (!this.explorationOrder.includes(result.value.node)) {
                    this.explorationOrder.push(result.value.node);
                    this.updateExplorationDisplay();
                }
                this.updateInfoFromStep(result.value);
            }
            
            // Always update renderer and stats
            this.renderer.update(result.value);
            this.updateStats(result.value);
        } else if (result.done) {
            // Generator is done without a final step
            console.log('Generator done with no final step');
            this.stop();
            this.updateInfo('Search completed.', 'info');
            return;
        }

        // If the generator is done and we haven't handled it yet
        if (result.done && !result.value) {
            console.log('Generator done with no value');
            this.stop();
            if (this.currentStep && this.currentStep.type === 'failure') {
                this.handleResult(this.currentStep);
            } else {
                this.updateInfo('Search completed.', 'info');
            }
        }
    }

    handleResult(step) {
        console.log('handleResult called with step:', step);
        console.log('step.type:', step.type);
        
        if (!step || !step.type) {
            console.log('Invalid step in handleResult');
            return;
        }
        
        if (step.type === 'goal') {
            console.log('GOAL REACHED!');
            this.renderer.update(step);
            this.updateStats(step);
            
            const isWeighted = this.currentAlgorithm === 'ucs';
            const costLabel = isWeighted ? 'Path Cost (weighted)' : 'Path Cost (unweighted)';
            const costValue = step.cost !== undefined ? step.cost : step.path.length - 1;
            
            const message = 'Goal reached! Path: ' + step.path.join(' -> ') + 
                        ' | ' + costLabel + ': ' + costValue;
            
            console.log('Goal message:', message);
            this.updateInfo(message, 'success');
            
            this.pathLength.textContent = step.path.length - 1;
            this.pathLength.className = 'stat-value';
            if (step.cost !== undefined) {
                this.pathCost.textContent = step.cost;
            } else {
                this.pathCost.textContent = step.path.length - 1 + ' (unweighted)';
            }
            this.pathCost.className = 'stat-value';
            
            this.updateExplorationDisplay();
            
        } else if (step.type === 'failure') {
            console.log('NO PATH FOUND!');
            this.showNoPathFound();
            this.renderer.draw();
        } else {
            console.log('Unknown step type:', step.type);
            this.updateInfo('Search completed.', 'warning');
        }
    }

    togglePause() {
        console.log('togglePause called, isRunning:', this.isRunning, 'isPaused:', this.isPaused);
        if (!this.isRunning) {
            this.start();
            return;
        }
        
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            this.updateInfo('Paused', 'info');
            console.log('Paused');
        } else {
            this.startInterval();
            this.updateInfo('Resumed', 'info');
            console.log('Resumed');
        }
        this.updateButtons();
    }

    stop() {
        console.log('stop() called');
        this.isRunning = false;
        this.isPaused = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        
        this.setControlsEnabled(true);
        this.updateButtons();
    }

    reset() {
        console.log('=== RESET CALLED ===');
        this.stop();
        this.generator = null;
        this.currentStep = null;
        this.explorationOrder = [];
        console.log('Exploration order reset to empty array');
        
        this.renderer.reset();
        console.log('Renderer reset');
        
        this.resetStats();
        console.log('Stats reset');
        
        this.updateExplorationDisplay();
        console.log('Exploration display updated');
        
        this.updateInfo('Reset. Ready to search.', 'info');
        this.updateButtons();
        console.log('=== RESET COMPLETE ===');
    }

    showNoPathFound() {
        console.log('showNoPathFound called');
        
        const algoName = this.algorithmSelect.options[this.algorithmSelect.selectedIndex].text;
        const startNode = this.startNodeInput.value.trim().toUpperCase();
        const goalNode = this.goalNodeInput.value.trim().toUpperCase();
        
        const message = 'No path found from ' + startNode + ' to ' + goalNode + 
                        ' using ' + algoName + '. The graph is disconnected or the goal is unreachable.';
        
        console.log('No path message:', message);
        this.updateInfo(message, 'error');
        
        // Update stats to show failure
        this.pathLength.textContent = 'No path';
        this.pathLength.className = 'stat-value no-path';
        this.pathCost.textContent = 'No path';
        this.pathCost.className = 'stat-value no-path';
        
        // Update exploration display to show failure
        const list = this.explorationList;
        const count = this.explorationCount;
        count.textContent = this.explorationOrder.length + ' nodes (no path)';
        
        let html = '';
        for (let i = 0; i < this.explorationOrder.length; i++) {
            const node = this.explorationOrder[i];
            html += '<span class="exploration-node visited">' + node + '</span>';
            if (i < this.explorationOrder.length - 1) {
                html += '<span class="exploration-arrow"> → </span>';
            }
        }
        html += ' <span class="exploration-failure">NO PATH FOUND</span>';
        list.innerHTML = html;
        list.scrollTop = list.scrollHeight;
    }

    updateInfo(message, type = 'info') {
        console.log('updateInfo called with message:', message, 'type:', type);
        console.log('infoPanel element:', this.infoPanel);
        
        const colors = {
            info: '#2c3e50',
            success: '#27ae60',
            error: '#e74c3c',
            warning: '#f39c12'
        };
        
        if (this.infoPanel) {
            const color = colors[type] || colors.info;
            const html = '<span style="color: ' + color + '; font-weight: bold;">' + message + '</span>';
            console.log('Setting infoPanel HTML to:', html);
            this.infoPanel.innerHTML = html;
            console.log('infoPanel innerHTML after update:', this.infoPanel.innerHTML);
        } else {
            console.error('infoPanel is null!');
        }
    }

    updateStats(step) {
        console.log('updateStats called with step:', step);
        if (step.explored !== undefined) {
            this.nodesExplored.textContent = step.explored;
        }
        if (step.path) {
            this.pathLength.textContent = step.path.length - 1;
            this.pathLength.className = 'stat-value';
        }
        if (step.cost !== undefined) {
            const isWeighted = this.currentAlgorithm === 'ucs';
            if (isWeighted) {
                this.pathCost.textContent = step.cost;
            } else {
                this.pathCost.textContent = step.path ? step.path.length - 1 : '-';
            }
            this.pathCost.className = 'stat-value';
        }
    }

    resetStats() {
        console.log('resetStats called');
        this.nodesExplored.textContent = '0';
        this.pathLength.textContent = '-';
        this.pathLength.className = 'stat-value';
        this.pathCost.textContent = '-';
        this.pathCost.className = 'stat-value';
    }

    updateInfoFromStep(step) {
        console.log('updateInfoFromStep called with step:', step);
        if (step.type === 'visit') {
            const isWeighted = this.currentAlgorithm === 'ucs';
            let info = 'Visiting: <strong>' + step.node + '</strong><br>';
            info += 'Path: ' + step.path.join(' -> ') + '<br>';
            
            if (step.depth !== undefined) {
                info += 'Depth: ' + step.depth;
                if (step.limit !== undefined) {
                    info += ' (Limit: ' + step.limit + ')';
                }
                info += '<br>';
            }
            
            if (step.cost !== undefined && isWeighted) {
                info += 'Cost (weighted): ' + step.cost + '<br>';
            } else if (step.path) {
                info += 'Cost (unweighted): ' + (step.path.length - 1) + '<br>';
            }
            
            info += 'Explored: ' + (step.explored || 0) + ' nodes';
            this.infoPanel.innerHTML = info;
        }
    }

    updateExplorationDisplay() {
        const list = this.explorationList;
        const count = this.explorationCount;
        
        console.log('updateExplorationDisplay called');
        console.log('Current explorationOrder:', this.explorationOrder);
        
        count.textContent = this.explorationOrder.length + ' nodes';
        
        if (this.explorationOrder.length === 0) {
            console.log('Exploration order is empty, showing empty message');
            list.innerHTML = '<span class="exploration-empty">No nodes explored yet</span>';
            return;
        }
        
        let html = '';
        for (let i = 0; i < this.explorationOrder.length; i++) {
            const node = this.explorationOrder[i];
            const isCurrent = (i === this.explorationOrder.length - 1);
            const className = isCurrent ? 'exploration-node current' : 'exploration-node visited';
            html += '<span class="' + className + '">' + node + '</span>';
            if (i < this.explorationOrder.length - 1) {
                html += '<span class="exploration-arrow"> → </span>';
            }
        }
        console.log('Generated HTML for exploration list:', html);
        list.innerHTML = html;
        list.scrollTop = list.scrollHeight;
    }

    cleanupDeletedNode(nodeId) {
        console.log('=== CLEANUP DELETED NODE ===');
        console.log('Node to cleanup:', nodeId);
        console.log('Exploration order BEFORE cleanup:', this.explorationOrder);
        console.log('Renderers animation state BEFORE cleanup:', this.renderer ? this.renderer.animationState : 'no renderer');
        
        // Remove from exploration order
        const beforeCount = this.explorationOrder.length;
        this.explorationOrder = this.explorationOrder.filter(n => n !== nodeId);
        const afterCount = this.explorationOrder.length;
        console.log('Removed from exploration order. Before:', beforeCount, 'After:', afterCount);
        console.log('Exploration order AFTER cleanup:', this.explorationOrder);
        
        // Update the exploration display
        this.updateExplorationDisplay();
        console.log('Exploration display updated');
        
        // Reset stats
        this.resetStats();
        console.log('Stats reset');
        
        // Clear the renderer's animation state
        if (this.renderer) {
            console.log('Clearing renderer animation state');
            this.renderer.animationState.visited = [];
            this.renderer.animationState.frontier = [];
            this.renderer.animationState.path = [];
            this.renderer.animationState.currentNode = null;
            this.renderer.draw();
            console.log('Renderer animation state after cleanup:', this.renderer.animationState);
        }
        
        // Reset the info panel
        this.updateInfo('Node ' + nodeId + ' deleted. Ready to search.', 'info');
        console.log('=== CLEANUP COMPLETE ===');
    }

    setControlsEnabled(enabled) {
        this.startBtn.disabled = !enabled;
        this.algorithmSelect.disabled = !enabled;
        this.startNodeInput.disabled = !enabled;
        this.goalNodeInput.disabled = !enabled;
        this.depthLimitInput.disabled = !enabled;
        this.speedSlider.disabled = !enabled;
        
        document.getElementById('edgeModeBtn').disabled = !enabled;
        document.getElementById('removeEdgeBtn').disabled = !enabled;
        document.getElementById('deleteNodeBtn').disabled = !enabled;
        document.getElementById('clearGraphBtn').disabled = !enabled;
        document.getElementById('sampleGraphBtn').disabled = !enabled;
        
        const opacity = enabled ? '1' : '0.5';
        this.startBtn.style.opacity = opacity;
        this.algorithmSelect.style.opacity = opacity;
        this.startNodeInput.style.opacity = opacity;
        this.goalNodeInput.style.opacity = opacity;
        this.depthLimitInput.style.opacity = opacity;
        this.speedSlider.style.opacity = opacity;
        
        document.getElementById('edgeModeBtn').style.opacity = opacity;
        document.getElementById('removeEdgeBtn').style.opacity = opacity;
        document.getElementById('deleteNodeBtn').style.opacity = opacity;
        document.getElementById('clearGraphBtn').style.opacity = opacity;
        document.getElementById('sampleGraphBtn').style.opacity = opacity;
        
        if (!enabled) {
            document.getElementById('graphCanvas').style.cursor = 'default';
        } else {
            document.getElementById('graphCanvas').style.cursor = 'crosshair';
        }
    }

    updateButtons() {
        if (this.isRunning && !this.isPaused) {
            this.startBtn.textContent = 'Start';
            this.startBtn.disabled = true;
            this.startBtn.style.opacity = '0.5';
            this.pauseBtn.textContent = 'Pause';
            this.pauseBtn.disabled = false;
            this.pauseBtn.style.opacity = '1';
        } else if (this.isRunning && this.isPaused) {
            this.pauseBtn.textContent = 'Resume';
            this.pauseBtn.disabled = false;
            this.pauseBtn.style.opacity = '1';
        } else {
            this.startBtn.textContent = 'Start';
            this.startBtn.disabled = false;
            this.startBtn.style.opacity = '1';
            this.pauseBtn.textContent = 'Pause';
            this.pauseBtn.disabled = true;
            this.pauseBtn.style.opacity = '0.5';
        }
        
        this.resetBtn.disabled = false;
        this.resetBtn.style.opacity = '1';
    }
}