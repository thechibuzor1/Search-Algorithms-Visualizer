export class Graph {
    constructor() {
        this.nodes = new Map();
        this.edges = new Map();
        this.weights = new Map();
        this.nextNodeId = 65;
        this.startNode = null;
        this.goalNode = null;
    }

    addNode(id, x, y) {
        if (!this.nodes.has(id)) {
            this.nodes.set(id, { 
                x: x, 
                y: y, 
                label: id,
                isStart: false,
                isGoal: false
            });
            this.edges.set(id, []);
            return true;
        }
        return false;
    }

    addEdge(from, to, weight = 1) {
        if (this.nodes.has(from) && this.nodes.has(to)) {
            if (!this.edges.get(from).includes(to)) {
                this.edges.get(from).push(to);
                this.edges.get(to).push(from);
                this.weights.set(from + '-' + to, weight);
                this.weights.set(to + '-' + from, weight);
                return true;
            }
        }
        return false;
    }

    removeEdge(from, to) {
        if (this.edges.has(from) && this.edges.has(to)) {
            const fromIndex = this.edges.get(from).indexOf(to);
            const toIndex = this.edges.get(to).indexOf(from);
            
            if (fromIndex > -1 && toIndex > -1) {
                this.edges.get(from).splice(fromIndex, 1);
                this.edges.get(to).splice(toIndex, 1);
                this.weights.delete(from + '-' + to);
                this.weights.delete(to + '-' + from);
                return true;
            }
        }
        return false;
    }

    removeNode(id) {
        if (this.nodes.has(id)) {
            console.log('Removing node:', id);
            
            // Get all neighbors of the node to be deleted
            const neighbors = this.edges.get(id) || [];
            console.log('Neighbors of', id, ':', neighbors);
            
            // Remove this node from all neighbors' edge lists
            for (const neighborId of neighbors) {
                const neighborEdges = this.edges.get(neighborId);
                if (neighborEdges) {
                    const index = neighborEdges.indexOf(id);
                    if (index > -1) {
                        neighborEdges.splice(index, 1);
                        console.log('Removed', id, 'from', neighborId, "'s edges");
                    }
                    // Also remove the weight
                    this.weights.delete(neighborId + '-' + id);
                    this.weights.delete(id + '-' + neighborId);
                }
            }
            
            // Remove the node's own edge list
            this.edges.delete(id);
            
            // Remove the node
            this.nodes.delete(id);
            
            // Clear start/goal if they were deleted
            if (this.startNode === id) this.startNode = null;
            if (this.goalNode === id) this.goalNode = null;
            
            console.log('Node', id, 'removed successfully');
            console.log('Remaining nodes:', Array.from(this.nodes.keys()));
            console.log('Remaining edges:', Array.from(this.edges.entries()));
            return true;
        }   
        return false;
    }

    getNeighbors(nodeId) {
        return this.edges.get(nodeId) || [];
    }

    getWeight(from, to) {
        return this.weights.get(from + '-' + to) || 1;
    }

    setStartNode(id) {
        if (this.nodes.has(id)) {
            if (this.startNode) {
                const oldStart = this.nodes.get(this.startNode);
                if (oldStart) oldStart.isStart = false;
            }
            this.startNode = id;
            const node = this.nodes.get(id);
            if (node) node.isStart = true;
            return true;
        }
        return false;
    }

    setGoalNode(id) {
        if (this.nodes.has(id)) {
            if (this.goalNode) {
                const oldGoal = this.nodes.get(this.goalNode);
                if (oldGoal) oldGoal.isGoal = false;
            }
            this.goalNode = id;
            const node = this.nodes.get(id);
            if (node) node.isGoal = true;
            return true;
        }
        return false;
    }

    getNode(id) {
        return this.nodes.get(id);
    }

    getAllNodes() {
        return Array.from(this.nodes.keys());
    }

    clear() {
        this.nodes.clear();
        this.edges.clear();
        this.weights.clear();
        this.startNode = null;
        this.goalNode = null;
        this.nextNodeId = 65;
    }

    getNextNodeId() {
        let id = String.fromCharCode(this.nextNodeId);
        let attempts = 0;
        while (this.nodes.has(id) && attempts < 26) {
            this.nextNodeId++;
            if (this.nextNodeId > 90) this.nextNodeId = 65;
            id = String.fromCharCode(this.nextNodeId);
            attempts++;
        }
        this.nextNodeId++;
        if (this.nextNodeId > 90) this.nextNodeId = 65;
        return id;
    }
}