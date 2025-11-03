// ============================================
// B-Tree Node Class
// ============================================
class BTreeNode {
    constructor(isLeaf = true) {
        this.keys = [];           // Array of keys in this node
        this.children = [];       // Array of child nodes
        this.isLeaf = isLeaf;     // Boolean indicating if node is a leaf
        this.x = 0;               // X coordinate for drawing
        this.y = 0;               // Y coordinate for drawing
    }
}

// ============================================
// B-Tree Class
// ============================================
class BTree {
    constructor(degree = 3) {
        this.degree = degree;                    // Maximum degree (order) of tree
        this.minKeys = Math.ceil(degree / 2) - 1; // Minimum keys per node (except root)
        this.maxKeys = degree - 1;               // Maximum keys per node
        this.root = null;                        // Root node of the tree
    }

    // Insert a key into the B-Tree
    insert(key) {
        if (this.root === null) {
            // Create root if tree is empty
            this.root = new BTreeNode(true);
            this.root.keys.push(key);
            logMessage(`Created root with key ${key}`, 'success');
            return true;
        }

        // Check if key already exists
        if (this.search(this.root, key) !== null) {
            logMessage(`Key ${key} already exists in tree`, 'error');
            return false;
        }

        // If root is full, split it
        if (this.root.keys.length === this.maxKeys) {
            const newRoot = new BTreeNode(false);
            newRoot.children.push(this.root);
            this.splitChild(newRoot, 0);
            this.root = newRoot;
            logMessage(`Root was full, created new root`, 'info');
        }

        // Insert key into non-full node
        this.insertNonFull(this.root, key);
        logMessage(`Successfully inserted key ${key}`, 'success');
        return true;
    }

    // Insert into a node that is not full
    insertNonFull(node, key) {
        let i = node.keys.length - 1;

        if (node.isLeaf) {
            // Insert key in sorted order
            node.keys.push(key);
            while (i >= 0 && key < node.keys[i]) {
                node.keys[i + 1] = node.keys[i];
                i--;
            }
            node.keys[i + 1] = key;
        } else {
            // Find child to insert into
            while (i >= 0 && key < node.keys[i]) {
                i--;
            }
            i++;

            // Split child if full
            if (node.children[i].keys.length === this.maxKeys) {
                this.splitChild(node, i);
                if (key > node.keys[i]) {
                    i++;
                }
            }
            this.insertNonFull(node.children[i], key);
        }
    }

    // Split a full child node
    splitChild(parent, index) {
        const fullChild = parent.children[index];
        const newChild = new BTreeNode(fullChild.isLeaf);
        const midIndex = Math.floor(this.maxKeys / 2);

        // Move second half of keys to new node
        newChild.keys = fullChild.keys.splice(midIndex + 1);
        const midKey = fullChild.keys.pop();

        // Move second half of children if not leaf
        if (!fullChild.isLeaf) {
            newChild.children = fullChild.children.splice(midIndex + 1);
        }

        // Insert mid key into parent
        parent.keys.splice(index, 0, midKey);
        parent.children.splice(index + 1, 0, newChild);

        logMessage(`Split node: moved key ${midKey} to parent`, 'warning');
    }

    // Search for a key in the tree
    search(node, key) {
        if (node === null) return null;

        let i = 0;
        while (i < node.keys.length && key > node.keys[i]) {
            i++;
        }

        if (i < node.keys.length && key === node.keys[i]) {
            return node;
        }

        if (node.isLeaf) {
            return null;
        }

        return this.search(node.children[i], key);
    }

    // Find a key and return the path
    find(key) {
        const path = [];
        this.findPath(this.root, key, path);
        return path;
    }

    // Helper to find path to a key
    findPath(node, key, path) {
        if (node === null) return false;

        path.push(node);
        let i = 0;
        while (i < node.keys.length && key > node.keys[i]) {
            i++;
        }

        if (i < node.keys.length && key === node.keys[i]) {
            return true;
        }

        if (node.isLeaf) {
            path.pop();
            return false;
        }

        return this.findPath(node.children[i], key, path);
    }

    // Delete a key from the tree
    delete(key) {
        if (this.root === null) {
            logMessage(`Tree is empty`, 'error');
            return false;
        }

        this.deleteKey(this.root, key);

        // If root becomes empty, make its only child the new root
        if (this.root.keys.length === 0) {
            if (!this.root.isLeaf && this.root.children.length > 0) {
                this.root = this.root.children[0];
                logMessage(`Root became empty, promoted child`, 'info');
            } else {
                this.root = null;
                logMessage(`Tree is now empty`, 'info');
            }
        }

        logMessage(`Successfully deleted key ${key}`, 'success');
        return true;
    }

    // Delete key from a node
    deleteKey(node, key) {
        let i = 0;
        while (i < node.keys.length && key > node.keys[i]) {
            i++;
        }

        if (i < node.keys.length && key === node.keys[i]) {
            // Key found in this node
            if (node.isLeaf) {
                node.keys.splice(i, 1);
            } else {
                this.deleteFromNonLeaf(node, i);
            }
        } else if (!node.isLeaf) {
            // Key might be in subtree
            const isInLastChild = (i === node.keys.length);
            
            if (node.children[i].keys.length < this.minKeys + 1) {
                this.fill(node, i);
            }

            if (isInLastChild && i > node.keys.length) {
                this.deleteKey(node.children[i - 1], key);
            } else {
                this.deleteKey(node.children[i], key);
            }
        }
    }

    // Delete from non-leaf node
    deleteFromNonLeaf(node, i) {
        const key = node.keys[i];

        if (node.children[i].keys.length >= this.minKeys + 1) {
            const predecessor = this.getPredecessor(node, i);
            node.keys[i] = predecessor;
            this.deleteKey(node.children[i], predecessor);
        } else if (node.children[i + 1].keys.length >= this.minKeys + 1) {
            const successor = this.getSuccessor(node, i);
            node.keys[i] = successor;
            this.deleteKey(node.children[i + 1], successor);
        } else {
            this.merge(node, i);
            this.deleteKey(node.children[i], key);
        }
    }

    // Get predecessor key
    getPredecessor(node, i) {
        let current = node.children[i];
        while (!current.isLeaf) {
            current = current.children[current.children.length - 1];
        }
        return current.keys[current.keys.length - 1];
    }

    // Get successor key
    getSuccessor(node, i) {
        let current = node.children[i + 1];
        while (!current.isLeaf) {
            current = current.children[0];
        }
        return current.keys[0];
    }

    // Fill a child node that has minimum keys
    fill(node, i) {
        // Borrow from left sibling
        if (i !== 0 && node.children[i - 1].keys.length >= this.minKeys + 1) {
            this.borrowFromPrev(node, i);
        }
        // Borrow from right sibling
        else if (i !== node.children.length - 1 && node.children[i + 1].keys.length >= this.minKeys + 1) {
            this.borrowFromNext(node, i);
        }
        // Merge with sibling
        else {
            if (i !== node.children.length - 1) {
                this.merge(node, i);
            } else {
                this.merge(node, i - 1);
            }
        }
    }

    // Borrow from previous sibling
    borrowFromPrev(node, childIndex) {
        const child = node.children[childIndex];
        const sibling = node.children[childIndex - 1];

        child.keys.unshift(node.keys[childIndex - 1]);
        node.keys[childIndex - 1] = sibling.keys.pop();

        if (!child.isLeaf) {
            child.children.unshift(sibling.children.pop());
        }
    }

    // Borrow from next sibling
    borrowFromNext(node, childIndex) {
        const child = node.children[childIndex];
        const sibling = node.children[childIndex + 1];

        child.keys.push(node.keys[childIndex]);
        node.keys[childIndex] = sibling.keys.shift();

        if (!child.isLeaf) {
            child.children.push(sibling.children.shift());
        }
    }

    // Merge a child with its sibling
    merge(node, i) {
        const child = node.children[i];
        const sibling = node.children[i + 1];

        child.keys.push(node.keys[i]);
        child.keys = child.keys.concat(sibling.keys);

        if (!child.isLeaf) {
            child.children = child.children.concat(sibling.children);
        }

        node.keys.splice(i, 1);
        node.children.splice(i + 1, 1);

        logMessage(`Merged two nodes`, 'warning');
    }

    // Clear the entire tree
    clear() {
        this.root = null;
        logMessage(`Tree cleared`, 'info');
    }
}

// ============================================
// Visualization Manager
// ============================================
class BTreeVisualizer {
    constructor(canvas, tree) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.tree = tree;
        this.nodeWidth = 80;
        this.nodeHeight = 40;
        this.levelGap = 100;
        this.horizontalGap = 20;
        this.highlightedPath = [];
        this.animationProgress = 0;
        this.isAnimating = false;

        // Set canvas size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        this.canvas.width = this.canvas.parentElement.clientWidth - 40;
        this.canvas.height = 600;
        this.draw();
    }

    // Main draw function
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.tree.root === null) {
            this.drawEmptyMessage();
            return;
        }

        // Calculate positions for all nodes
        this.calculatePositions();

        // Draw connections first
        this.drawConnections(this.tree.root);

        // Draw nodes on top
        this.drawNode(this.tree.root);
    }

    drawEmptyMessage() {
        this.ctx.fillStyle = '#adb5bd';
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Tree is empty. Insert some values to begin.', 
            this.canvas.width / 2, this.canvas.height / 2);
    }

    // Calculate positions for all nodes using level-order traversal
    calculatePositions() {
        if (this.tree.root === null) return;

        const levels = [];
        this.getLevels(this.tree.root, 0, levels);

        // Position nodes level by level
        levels.forEach((level, depth) => {
            const totalWidth = level.length * (this.nodeWidth + this.horizontalGap);
            let startX = (this.canvas.width - totalWidth) / 2;

            level.forEach((node, i) => {
                node.x = startX + i * (this.nodeWidth + this.horizontalGap) + this.nodeWidth / 2;
                node.y = 50 + depth * this.levelGap;
            });
        });
    }

    // Get nodes organized by levels
    getLevels(node, depth, levels) {
        if (node === null) return;

        if (!levels[depth]) {
            levels[depth] = [];
        }
        levels[depth].push(node);

        if (!node.isLeaf) {
            node.children.forEach(child => {
                this.getLevels(child, depth + 1, levels);
            });
        }
    }

    // Draw connections between nodes
    drawConnections(node) {
        if (node === null || node.isLeaf) return;

        node.children.forEach(child => {
            this.ctx.beginPath();
            this.ctx.moveTo(node.x, node.y + this.nodeHeight / 2);
            this.ctx.lineTo(child.x, child.y - this.nodeHeight / 2);
            this.ctx.strokeStyle = '#adb5bd';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            this.drawConnections(child);
        });
    }

    // Draw a single node
    drawNode(node) {
        if (node === null) return;

        const isHighlighted = this.highlightedPath.includes(node);
        const keyWidth = this.nodeWidth / Math.max(node.keys.length, 1);

        // Draw each key as a separate cell
        node.keys.forEach((key, i) => {
            const x = node.x - this.nodeWidth / 2 + i * keyWidth;
            const y = node.y - this.nodeHeight / 2;

            // Draw rectangle
            this.ctx.fillStyle = isHighlighted ? '#ffd93d' : '#667eea';
            this.ctx.fillRect(x, y, keyWidth, this.nodeHeight);

            // Draw border
            this.ctx.strokeStyle = '#495057';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x, y, keyWidth, this.nodeHeight);

            // Draw key text
            this.ctx.fillStyle = isHighlighted ? '#333' : 'white';
            this.ctx.font = 'bold 16px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(key, x + keyWidth / 2, y + this.nodeHeight / 2);
        });

        // Recursively draw children
        if (!node.isLeaf) {
            node.children.forEach(child => this.drawNode(child));
        }
    }

    // Highlight path to a key
    highlightPath(path) {
        this.highlightedPath = path;
        this.draw();

        // Clear highlight after 2 seconds
        setTimeout(() => {
            this.highlightedPath = [];
            this.draw();
        }, 2000);
    }
}

// ============================================
// UI Controller and Event Handlers
// ============================================
let btree = new BTree(3);
let visualizer;

// Logging function
function logMessage(message, type = 'info') {
    const log = document.getElementById('log');
    const entry = document.createElement('div');
    entry.className = type;
    const timestamp = new Date().toLocaleTimeString();
    entry.textContent = `[${timestamp}] ${message}`;
    log.appendChild(entry);
    log.scrollTop = log.scrollHeight;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('btreeCanvas');
    visualizer = new BTreeVisualizer(canvas, btree);
    
    logMessage('B-Tree Visualizer initialized with degree 3', 'success');

    // Set Degree Button
    document.getElementById('setDegree').addEventListener('click', () => {
        const degree = parseInt(document.getElementById('degree').value);
        if (degree < 2) {
            logMessage('Degree must be at least 2', 'error');
            return;
        }
        btree = new BTree(degree);
        visualizer.tree = btree;
        visualizer.draw();
        logMessage(`Degree set to ${degree}. Tree cleared.`, 'success');
    });

    // Insert Button
    document.getElementById('insertBtn').addEventListener('click', () => {
        const value = parseInt(document.getElementById('insertValue').value);
        if (isNaN(value)) {
            logMessage('Please enter a valid number', 'error');
            return;
        }
        btree.insert(value);
        visualizer.draw();
        document.getElementById('insertValue').value = '';
    });

    // Insert on Enter key
    document.getElementById('insertValue').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('insertBtn').click();
        }
    });

    // Delete Button
    document.getElementById('deleteBtn').addEventListener('click', () => {
        const value = parseInt(document.getElementById('deleteValue').value);
        if (isNaN(value)) {
            logMessage('Please enter a valid number', 'error');
            return;
        }
        const found = btree.search(btree.root, value);
        if (found === null) {
            logMessage(`Key ${value} not found in tree`, 'error');
        } else {
            btree.delete(value);
            visualizer.draw();
        }
        document.getElementById('deleteValue').value = '';
    });

    // Delete on Enter key
    document.getElementById('deleteValue').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('deleteBtn').click();
        }
    });

    // Find Button
    document.getElementById('findBtn').addEventListener('click', () => {
        const value = parseInt(document.getElementById('findValue').value);
        if (isNaN(value)) {
            logMessage('Please enter a valid number', 'error');
            return;
        }
        const path = btree.find(value);
        if (path.length === 0) {
            logMessage(`Key ${value} not found in tree`, 'error');
        } else {
            logMessage(`Key ${value} found! Path highlighted.`, 'success');
            visualizer.highlightPath(path);
        }
        document.getElementById('findValue').value = '';
    });

    // Find on Enter key
    document.getElementById('findValue').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('findBtn').click();
        }
    });

    // Clear Button
    document.getElementById('clearBtn').addEventListener('click', () => {
        btree.clear();
        visualizer.draw();
    });

    // Random Insert Button
    document.getElementById('randomBtn').addEventListener('click', () => {
        const randomValue = Math.floor(Math.random() * 99) + 1;
        btree.insert(randomValue);
        visualizer.draw();
    });

    // Clear Log Button
    document.getElementById('clearLog').addEventListener('click', () => {
        document.getElementById('log').innerHTML = '';
        logMessage('Log cleared', 'info');
    });
});