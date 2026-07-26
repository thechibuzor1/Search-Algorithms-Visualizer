// Breadth-First Search
export function* bfsStepByStep(graph, start, goal) {
    const visited = new Set();
    const queue = [[start]];
    visited.add(start);

    while (queue.length > 0) {
        const path = queue.shift();
        const node = path[path.length - 1];

        yield { 
            type: 'visit', 
            node: node, 
            path: path, 
            frontier: queue.map(p => p[p.length - 1]), 
            visited: Array.from(visited),
            explored: visited.size
        };

        if (node === goal) {
            yield { type: 'goal', path: path, cost: path.length - 1 };
            return;
        }

        const neighbors = graph.getNeighbors(node);
        const sortedNeighbors = [...neighbors].sort(); // Alphabetical sort (copy to avoid mutation)
        for (const neighbor of sortedNeighbors) {
            if (!visited.has(neighbor)) {
                visited.add(neighbor);
                queue.push([...path, neighbor]);
            }
        }
    }
    yield { type: 'failure' };
}

// Depth-First Search
export function* dfsStepByStep(graph, start, goal) {
    const visited = new Set();
    const stack = [[start]];

    while (stack.length > 0) {
        const path = stack.pop();
        const node = path[path.length - 1];

        if (!visited.has(node)) {
            visited.add(node);
            yield { 
                type: 'visit', 
                node: node, 
                path: path, 
                frontier: stack.map(p => p[p.length - 1]), 
                visited: Array.from(visited),
                explored: visited.size
            };

            if (node === goal) {
                yield { type: 'goal', path: path, cost: path.length - 1 };
                return;
            }

            const neighbors = graph.getNeighbors(node);
            const sortedNeighbors = [...neighbors].sort().reverse(); // Reverse alphabetical for DFS
            for (const neighbor of sortedNeighbors) {
                if (!visited.has(neighbor)) {
                    stack.push([...path, neighbor]);
                }
            }
        }
    }
    yield { type: 'failure' };
}

// Depth-Limited Search
export function* dlsStepByStep(graph, start, goal, limit = 3) {
    const visited = new Set();
    const stack = [[start, 0]];

    while (stack.length > 0) {
        const [path, depth] = stack.pop();
        const node = path[path.length - 1];

        if (!visited.has(node)) {
            visited.add(node);
            yield { 
                type: 'visit', 
                node: node, 
                path: path, 
                depth: depth, 
                limit: limit,
                frontier: stack.map(([p]) => p[p.length - 1]), 
                visited: Array.from(visited),
                explored: visited.size
            };

            if (node === goal) {
                yield { type: 'goal', path: path, cost: path.length - 1, depth: depth };
                return;
            }

            if (depth < limit) {
                const neighbors = graph.getNeighbors(node);
                const sortedNeighbors = [...neighbors].sort().reverse(); // Reverse alphabetical for DLS
                for (const neighbor of sortedNeighbors) {
                    if (!visited.has(neighbor)) {
                        stack.push([[...path, neighbor], depth + 1]);
                    }
                }
            } else {
                yield { type: 'cutoff', node: node, depth: depth, limit: limit };
            }
        }
    }
    yield { type: 'failure' };
}

// Iterative Deepening Search
export function* idsStepByStep(graph, start, goal) {
    let limit = 0;
    let totalExplored = 0;
    
    while (true) {
        const generator = dlsStepByStep(graph, start, goal, limit);
        let cutoffOccurred = false;
        
        for (const step of generator) {
            if (step.type === 'visit' && step.explored) {
                totalExplored = Math.max(totalExplored, step.explored);
            }
            yield { ...step, limit: limit, totalExplored: totalExplored };
            
            if (step.type === 'cutoff') {
                cutoffOccurred = true;
            }
            if (step.type === 'goal') {
                return;
            }
        }
        
        if (!cutoffOccurred) {
            yield { type: 'failure' };
            return;
        }
        limit++;
    }
}

// Uniform Cost Search
export function* ucsStepByStep(graph, start, goal) {
    const visited = new Set();
    const priorityQueue = [];
    priorityQueue.push({ path: [start], cost: 0 });

    while (priorityQueue.length > 0) {
        priorityQueue.sort((a, b) => a.cost - b.cost);
        const { path, cost } = priorityQueue.shift();
        const node = path[path.length - 1];

        if (visited.has(node)) continue;
        visited.add(node);

        yield { 
            type: 'visit', 
            node: node, 
            path: path, 
            cost: cost,
            frontier: priorityQueue.map(item => item.path[item.path.length - 1]), 
            visited: Array.from(visited),
            explored: visited.size
        };

        if (node === goal) {
            yield { type: 'goal', path: path, cost: cost };
            return;
        }

        const neighbors = graph.getNeighbors(node);
        // For UCS, sorting by node label for consistent ordering when costs are equal
        const sortedNeighbors = [...neighbors].sort();
        for (const neighbor of sortedNeighbors) {
            if (!visited.has(neighbor)) {
                const newCost = cost + graph.getWeight(node, neighbor);
                const newPath = [...path, neighbor];
                
                const existingIndex = priorityQueue.findIndex(
                    item => item.path[item.path.length - 1] === neighbor && item.cost > newCost
                );
                if (existingIndex > -1) {
                    priorityQueue[existingIndex] = { path: newPath, cost: newCost };
                } else if (!priorityQueue.some(item => item.path[item.path.length - 1] === neighbor)) {
                    priorityQueue.push({ path: newPath, cost: newCost });
                }
            }
        }
    }
    yield { type: 'failure' };
}