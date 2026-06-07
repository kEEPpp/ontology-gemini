const fs = require('fs');
const path = require('path');

function main() {
    const baseDir = __dirname;
    const inputFile = path.join(baseDir, 'example_data', 'building_history.txt');
    const outputDir = path.join(baseDir, 'graph');
    
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir);
    }
    
    const nodesFile = path.join(outputDir, 'nodes.jsonl');
    const edgesFile = path.join(outputDir, 'edges.jsonl');
    
    console.log(`Reading raw history file: ${inputFile}`);
    if (!fs.existsSync(inputFile)) {
        console.error(`Error: input file not found at ${inputFile}`);
        return;
    }
    
    const text = fs.readFileSync(inputFile, 'utf8');

    // 1. 빌딩 정보 추출
    const buildingRegex = /건물명:\s*([^\n\(\s]+)\s*\(([^,]+),\s*(\d+)층,\s*대지\s*면적\s*([\d,]+)\s*sqft\)/;
    const buildingMatch = text.match(buildingRegex);
    let buildingNode = null;
    let buildingId = "B_01";
    
    if (buildingMatch) {
        const buildingName = buildingMatch[1].trim();
        const buildingDesc = buildingMatch[2].trim();
        const buildingFloors = parseInt(buildingMatch[3], 10);
        const buildingArea = parseInt(buildingMatch[4].replace(/,/g, ''), 10);
        
        buildingNode = {
            id: buildingId,
            label: "Building",
            properties: {
                name: buildingName,
                description: buildingDesc,
                floors: buildingFloors,
                area_sqft: buildingArea
            }
        };
    } else {
        console.error("Building info not found!");
        return;
    }

    const nodes = [buildingNode];
    const edges = [];
    
    // 중복 저장을 막기 위한 캐시
    const contractorCache = {};
    const personCache = {};

    // 2. 하자 이력 블록 파싱 (하자 이력 단위로 나누기)
    const blocks = text.split(/-{10,}/);
    
    blocks.forEach((block) => {
        if (!block.includes("하자 이력")) return;
        
        // 필드별 매칭
        const titleMatch = block.match(/\[하자\s*이력\s*(\d+):\s*([^\]\n]+)\]/);
        const dateMatch = block.match(/-\s*발생일자:\s*([\d-]+)/);
        const locMatch = block.match(/-\s*발생위치:\s*([^\n]+)/);
        const descMatch = block.match(/-\s*하자\s*내용:\s*([^\n]+)/);
        const actionMatch = block.match(/-\s*보수\s*조치:\s*([^\n]+)/);
        const contractorMatch = block.match(/-\s*매칭\s*업체:\s*\[업체\s*([^\]]+)\]\s*([^\n]+)/);
        const costMatch = block.match(/-\s*복구비용:\s*\$([\d,]+)/);
        const managerMatch = block.match(/계약\s*담당:\s*([^\(]+)\s*\(([^)]+)\)/);
        
        if (titleMatch && dateMatch) {
            const num = titleMatch[1];
            const title = titleMatch[2].trim();
            const issueId = `I_${num.padStart(2, '0')}`;
            
            const cost = costMatch ? parseInt(costMatch[1].replace(/,/g, ''), 10) : 0;
            const location = locMatch ? locMatch[1].trim() : "";
            const desc = descMatch ? descMatch[1].trim() : "";
            const action = actionMatch ? actionMatch[1].trim() : "";
            
            // 1) Issue 노드 추가
            const issueNode = {
                id: issueId,
                label: "Issue",
                properties: {
                    title: title,
                    date: dateMatch[1],
                    location: location,
                    cost: cost,
                    description: desc,
                    action_taken: action
                }
            };
            nodes.push(issueNode);
            
            // 2) Building -> Issue 엣지 추가
            edges.push({
                source: buildingId,
                target: issueId,
                type: "HAS_ISSUE",
                properties: {}
            });
            
            // 3) Contractor 노드 및 Edge 추가
            if (contractorMatch) {
                const cCode = contractorMatch[1].trim();
                const cName = contractorMatch[2].trim();
                const cId = `C_${cCode}`;
                
                if (!contractorCache[cId]) {
                    const contractorNode = {
                        id: cId,
                        label: "Contractor",
                        properties: {
                            code: cCode,
                            company_name: cName
                        }
                    };
                    nodes.push(contractorNode);
                    contractorCache[cId] = cName;
                }
                
                edges.push({
                    source: issueId,
                    target: cId,
                    type: "REPAIRED_BY",
                    properties: {
                        cost: cost,
                        completion_date: dateMatch[1]
                    }
                });
            }
            
            // 4) Person 노드 및 Edge 추가
            if (managerMatch) {
                const role = managerMatch[1].trim();
                const pNameInfo = managerMatch[2].trim();
                
                let roleFull = "Project Architect";
                if (role.includes("SPM")) {
                    roleFull = "Senior Project Manager";
                } else if (role.includes("PM")) {
                    roleFull = "Project Manager";
                }
                
                const pId = `P_${pNameInfo.replace(/-/g, '_')}`;
                
                if (!personCache[pId]) {
                    const personNode = {
                        id: pId,
                        label: "Person",
                        properties: {
                            name: pNameInfo,
                            role: roleFull
                        }
                    };
                    nodes.push(personNode);
                    personCache[pId] = pNameInfo;
                }
                
                edges.push({
                    source: pId,
                    target: issueId,
                    type: "CONTRACTED_BY",
                    properties: {
                        role: role_full = roleFull
                    }
                });
            }
        }
    });

    // 3. JSONL 파일 출력
    const nodesStream = fs.createWriteStream(nodesFile, { encoding: 'utf8' });
    nodes.forEach(node => {
        nodesStream.write(JSON.stringify(node) + '\n');
    });
    nodesStream.end();
    
    const edgesStream = fs.createWriteStream(edgesFile, { encoding: 'utf8' });
    edges.forEach(edge => {
        edgesStream.write(JSON.stringify(edge) + '\n');
    });
    edgesStream.end();
    
    console.log("Extraction successful!");
    console.log(`- Nodes generated: ${nodes.length} and saved to ${nodesFile}`);
    console.log(`- Edges generated: ${edges.length} and saved to ${edgesFile}`);
}

main();
