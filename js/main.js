import { Graph } from './Graph.js';
import { Renderer } from './Renderer.js';
import { Controller } from './Controller.js';

console.log('main.js loaded successfully');

// Initialize application
const graph = new Graph();
const renderer = new Renderer('graphCanvas', graph);
const controller = new Controller(graph, renderer);

// Edge mode button handler
document.getElementById('edgeModeBtn').addEventListener('click', () => {
    renderer.toggleEdgeMode();
});

// Remove edge button handler
document.getElementById('removeEdgeBtn').addEventListener('click', () => {
    renderer.toggleRemoveMode();
});

// Delete node button handler - ADD THIS
document.getElementById('deleteNodeBtn').addEventListener('click', () => {
    renderer.toggleDeleteMode();
});

// Clear graph
document.getElementById('clearGraphBtn').addEventListener('click', () => {
    if (confirm('Clear the entire graph?')) {
        graph.clear();
        renderer.reset();
        controller.reset();
        document.getElementById('infoPanel').innerHTML = 'Graph cleared.';
        console.log('Graph cleared');
    }
});

// Load sample graph
document.getElementById('sampleGraphBtn').addEventListener('click', () => {
    createSampleGraph(graph, renderer, controller);
});

function createSampleGraph(graph, renderer, controller) {
    console.log('Creating sample graph...');
    graph.clear();
    renderer.reset();
    controller.reset();

    const nodes = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const positions = {
        'A': {x: 100, y: 100},
        'B': {x: 300, y: 80},
        'C': {x: 500, y: 100},
        'D': {x: 700, y: 80},
        'E': {x: 200, y: 280},
        'F': {x: 400, y: 300},
        'G': {x: 600, y: 280},
        'H': {x: 800, y: 300}
    };
    
    const edges = [
        ['A', 'B', 2],
        ['A', 'E', 1],
        ['B', 'C', 3],
        ['B', 'F', 2],
        ['C', 'D', 1],
        ['C', 'G', 4],
        ['D', 'H', 2],
        ['E', 'F', 2],
        ['F', 'G', 1],
        ['G', 'H', 3]
    ];

    nodes.forEach(id => {
        graph.addNode(id, positions[id].x, positions[id].y);
    });
    
    edges.forEach(([from, to, weight]) => {
        graph.addEdge(from, to, weight);
    });

    graph.setStartNode('A');
    graph.setGoalNode('H');
    
    document.getElementById('startNode').value = 'A';
    document.getElementById('goalNode').value = 'H';
    
    renderer.draw();
    document.getElementById('infoPanel').innerHTML = 
        'Sample graph loaded! Start: A, Goal: H. Click Start to begin.';
    
    console.log('Sample graph created with nodes:', nodes.length, 'edges:', edges.length);
}

// Initialize with sample graph
createSampleGraph(graph, renderer, controller);

console.log('Search Algorithm Visualizer ready!');
console.log('Instructions:');
console.log('  - Click canvas to add nodes');
console.log('  - Click "Edge Mode" to connect nodes');
console.log('  - Click "Remove Edge" then click an edge to delete it');
console.log('  - Click "Delete Node" then click a node to delete it');
console.log('  - Right-click node to set as start/goal');
console.log('  - Press Space to pause/resume');
console.log('  - Press R to reset');

// Export for debugging
window.graph = graph;
window.renderer = renderer;
window.controller = controller;