import { 
    bfsStepByStep, 
    dfsStepByStep, 
    dlsStepByStep, 
    idsStepByStep, 
    ucsStepByStep 
} from './algorithms.js';

export class Controller {
    constructor(graph, renderer) {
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

        this.setupEventListeners();
    }

    setupEventListeners() {
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.resetBtn.addEventListener('click', () => this.reset());

        this.speedSlider.addEventListener('input', (e) => {
            this.delay = parseInt(e.target.value);
            this.updateSpeedLabel();
            if (this.isRunning && !this.isPaused) {
                this.restartInterval();
            }
        });

        this.algorithmSelect.addEventListener('change', () => {
            this.currentAlgorithm = this.algorithmSelect.value;
            this.toggleDepthLimit();
            this.updateAlgorithmNote();
            this.reset();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === ' ' || e.key === 'Space') {
                e.preventDefault();
                this.togglePause();
            }
            if (e.key === 'r' || e.key === 'R') {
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
        const isWeighted = algo === 'ucs';
        
        if (isWeighted) {
            note.innerHTML = `
                <strong>Note:</strong> UCS uses <strong class="weighted">weighted</strong> edges. 
                Path cost is the sum of edge weights.
            `;
        } else {
            const algoName = this.algorithmSelect.options[this.algorithmSelect.selectedIndex].text;
            note.innerHTML = `
                <strong>Note:</strong> ${algoName} uses <strong class="unweighted">unweighted</strong> edges. 
                All edges have cost 1. Path cost = path length.
            `;
        }
    }

    updateSpeedLabel() {
        const speed = this.delay;
        if (speed >= 800) this.speedLabel.textContent = 'Slow';
        else if (speed >= 400) this.speedLabel.textContent = 'Medium';
        else if (speed >= 200) this.speedLabel.textContent = 'Fast';
        else this.speedLabel.textContent = 'Very Fast';
    }

    start() {
        if (this.isRunning && !this.isPaused) return;
        if (this.isRunning && this.isPaused) {
            this.isPaused = false;
            this.startInterval();
            this.updateButtons();
            return;
        }

        const startNode = this.startNodeInput.value.trim().toUpperCase();
        const goalNode = this.goalNodeInput.value.trim().toUpperCase();
        
        if (!this.graph.nodes.has(startNode)) {
            this.updateInfo('Start node ' + startNode + ' does not exist!', 'error');
            return;
        }
        if (!this.graph.nodes.has(goalNode)) {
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
        } catch (error) {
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
        if (!this.generator) return;
        
        const result = this.generator.next();
        this.currentStep = result.value;

        if (result.done) {
            this.stop();
            if (this.currentStep) {
                this.handleResult(this.currentStep);
            }
            return;
        }

        // Track exploration order
        if (result.value.type === 'visit' && result.value.node) {
            if (!this.explorationOrder.includes(result.value.node)) {
                this.explorationOrder.push(result.value.node);
                this.updateExplorationDisplay();
            }
        }

        this.renderer.update(result.value);
        this.updateStats(result.value);
        this.updateInfoFromStep(result.value);
    }

    togglePause() {
        if (!this.isRunning) {
            this.start();
            return;
        }
        
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            this.updateInfo('Paused', 'info');
        } else {
            this.startInterval();
            this.updateInfo('Resumed', 'info');
        }
        this.updateButtons();
    }

    stop() {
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
        this.stop();
        this.generator = null;
        this.currentStep = null;
        this.explorationOrder = [];
        this.renderer.reset();
        this.resetStats();
        this.updateExplorationDisplay();
        this.updateInfo('Reset. Ready to search.', 'info');
        this.updateButtons();
    }

    handleResult(step) {
        if (step.type === 'goal') {
            this.renderer.update(step);
            this.updateStats(step);
            
            const isWeighted = this.currentAlgorithm === 'ucs';
            const costLabel = isWeighted ? 'Path Cost (weighted)' : 'Path Cost (unweighted)';
            
            this.updateInfo(
                'Goal reached! Path: ' + step.path.join(' -> ') + 
                ' | ' + costLabel + ': ' + (step.cost !== undefined ? step.cost : step.path.length - 1),
                'success'
            );
            
            this.pathLength.textContent = step.path.length - 1;
            if (step.cost !== undefined) {
                this.pathCost.textContent = step.cost;
            } else {
                this.pathCost.textContent = step.path.length - 1 + ' (unweighted)';
            }
            
            // Final exploration order update
            this.updateExplorationDisplay();
        } else if (step.type === 'failure') {
            this.updateInfo('No path found!', 'error');
        } else {
            this.updateInfo('Search completed.', 'warning');
        }
    }

    updateStats(step) {
        if (step.explored !== undefined) {
            this.nodesExplored.textContent = step.explored;
        }
        if (step.path) {
            this.pathLength.textContent = step.path.length - 1;
        }
        if (step.cost !== undefined) {
            const isWeighted = this.currentAlgorithm === 'ucs';
            if (isWeighted) {
                this.pathCost.textContent = step.cost;
            } else {
                this.pathCost.textContent = step.path ? step.path.length - 1 : '-';
            }
        }
    }

    resetStats() {
        this.nodesExplored.textContent = '0';
        this.pathLength.textContent = '-';
        this.pathCost.textContent = '-';
    }

    updateInfoFromStep(step) {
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
        
        count.textContent = this.explorationOrder.length + ' nodes';
        
        if (this.explorationOrder.length === 0) {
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
        list.innerHTML = html;
        
        // Auto-scroll to bottom
        list.scrollTop = list.scrollHeight;
    }

    updateInfo(message, type = 'info') {
        const colors = {
            info: '#2c3e50',
            success: '#27ae60',
            error: '#e74c3c',
            warning: '#f39c12'
        };
        this.infoPanel.innerHTML = '<span style="color: ' + (colors[type] || colors.info) + '">' + message + '</span>';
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