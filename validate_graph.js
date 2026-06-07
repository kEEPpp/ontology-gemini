const fs = require('fs');
const path = require('path');
const readline = require('readline');

async function main() {
    const baseDir = __dirname;
    const nodesFile = path.join(baseDir, 'graph', 'nodes.jsonl');
    const edgesFile = path.join(baseDir, 'graph', 'edges.jsonl');
    
    console.log("==================================================");
    console.log("🔍 [Quality Assurance] Ontology Graph Validation (Node.js)");
    console.log("==================================================");
    
    if (!fs.existsSync(nodesFile)) {
        console.error(`❌ Error: nodes.jsonl not found at ${nodesFile}`);
        return;
    }
    
    if (!fs.existsSync(edgesFile)) {
        console.error(`❌ Error: edges.jsonl not found at ${edgesFile}`);
        return;
    }

    const errors = [];
    const nodeIds = new Set();
    const nodeLabels = {};
    
    // 1. nodes.jsonl 검증
    console.log("1. Validating nodes.jsonl...");
    const nodesLineReader = readline.createInterface({
        input: fs.createReadStream(nodesFile),
        crlfDelay: Infinity
    });
    
    let nodeLineNum = 0;
    for await (const line of nodesLineReader) {
        nodeLineNum++;
        const trimmed = line.trim();
        if (!trimmed) continue;
        
        let node;
        try {
            node = JSON.parse(trimmed);
        } catch (e) {
            errors.push(`[nodes.jsonl Line ${nodeLineNum}] Invalid JSON format: ${e.message}`);
            continue;
        }
        
        // 필수 필드 검사
        const requiredFields = ["id", "label", "properties"];
        requiredFields.forEach(field => {
            if (!(field in node)) {
                errors.push(`[nodes.jsonl Line ${nodeLineNum}] Missing required field: '${field}'`);
            }
        });
        
        const nId = node.id;
        const nLabel = node.label;
        
        if (nId) {
            if (nodeIds.has(nId)) {
                errors.push(`[nodes.jsonl Line ${nodeLineNum}] Duplicate Node ID found: '${nId}'`);
            }
            nodeIds.add(nId);
        }
        
        if (nLabel) {
            nodeLabels[nLabel] = (nodeLabels[nLabel] || 0) + 1;
        }
    }

    // 2. edges.jsonl 검증
    console.log("2. Validating edges.jsonl...");
    const edgesLineReader = readline.createInterface({
        input: fs.createReadStream(edgesFile),
        crlfDelay: Infinity
    });
    
    let edgeLineNum = 0;
    let totalEdgesCount = 0;
    const edgeTypes = {};
    
    for await (const line of edgesLineReader) {
        edgeLineNum++;
        const trimmed = line.trim();
        if (!trimmed) continue;
        
        let edge;
        try {
            edge = JSON.parse(trimmed);
        } catch (e) {
            errors.push(`[edges.jsonl Line ${edgeLineNum}] Invalid JSON format: ${e.message}`);
            continue;
        }
        
        // 필수 필드 검사
        const requiredFields = ["source", "target", "type", "properties"];
        requiredFields.forEach(field => {
            if (!(field in edge)) {
                errors.push(`[edges.jsonl Line ${edgeLineNum}] Missing required field: '${field}'`);
            }
        });
        
        const source = edge.source;
        const target = edge.target;
        const eType = edge.type;
        
        if (source && !nodeIds.has(source)) {
            errors.push(`[edges.jsonl Line ${edgeLineNum}] Dangling Edge: Source node ID '${source}' does not exist in nodes.jsonl`);
        }
        if (target && !nodeIds.has(target)) {
            errors.push(`[edges.jsonl Line ${edgeLineNum}] Dangling Edge: Target node ID '${target}' does not exist in nodes.jsonl`);
        }
        
        if (eType) {
            edgeTypes[eType] = (edgeTypes[eType] || 0) + 1;
            totalEdgesCount++;
        }
    }

    console.log("==================================================");
    console.log("📊 Validation Results Report");
    console.log("==================================================");
    
    if (errors.length > 0) {
        console.log(`❌ Validation FAILED with ${errors.length} error(s):`);
        errors.slice(0, 20).forEach(err => {
            console.log(`  - ${err}`);
        });
        if (errors.length > 20) {
            console.log(`  ...and ${errors.length - 20} more errors.`);
        }
        console.log("\n💡 Tip: Please check the output details and correct nodes.jsonl or edges.jsonl.");
    } else {
        console.log("✅ Validation SUCCESS! No integrity issues found.");
        console.log("\n📈 Graph Summary Statistics:");
        console.log(`  - Total Unique Nodes: ${nodeIds.size}`);
        console.log(`  - Total Relations (Edges): ${totalEdgesCount}`);
        console.log("\n  - Node Types Distribution:");
        Object.entries(nodeLabels).forEach(([lbl, count]) => {
            console.log(`    * ${lbl}: ${count}`);
        });
        console.log("\n  - Edge Types Distribution:");
        Object.entries(edgeTypes).forEach(([typ, count]) => {
            console.log(`    * ${typ}: ${count}`);
        });
    }
    console.log("==================================================");
}

main();
