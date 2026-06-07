import re
import os
import json

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    input_file = os.path.join(base_dir, "example_data", "building_history.txt")
    output_dir = os.path.join(base_dir, "graph")
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
        
    nodes_file = os.path.join(output_dir, "nodes.jsonl")
    edges_file = os.path.join(output_dir, "edges.jsonl")
    
    print(f"Reading raw history file: {input_file}")
    with open(input_file, "r", encoding="utf-8") as f:
        text = f.read()

    # 1. 빌딩 정보 추출
    building_match = re.search(r"건물명:\s*([^\n\(\s]+)\s*\(([^,]+),\s*(\d+)층,\s*대지\s*면적\s*([\d,]+)\s*sqft\)", text)
    if building_match:
        building_id = "B_01"
        building_name = building_match.group(1).strip()
        building_desc = building_match.group(2).strip()
        building_floors = int(building_match.group(3))
        building_area = int(building_match.group(4).replace(",", ""))
        
        building_node = {
            "id": building_id,
            "label": "Building",
            "properties": {
                "name": building_name,
                "description": building_desc,
                "floors": building_floors,
                "area_sqft": building_area
            }
        }
    else:
        print("Building info not found!")
        return

    # 2. 하자 이력 블록 파싱
    issue_blocks = re.findall(r"\[하자\s*이력\s*(\d+):[^\n]+.*?복구비용:\s*\$([\d,]+)\n- 계약\s*담당:\s*([^\n]+)", text, re.DOTALL)
    
    nodes = [building_node]
    edges = []
    
    # 중복 저장을 막기 위한 캐시
    contractor_cache = {}
    person_cache = {}
    
    # 세부 하자를 다시 블록 단위로 쪼개어 세밀하게 파싱
    blocks = re.split(r"-{10,}", text)
    issue_id_counter = 1
    
    for block in blocks:
        if "하자 이력" not in block:
            continue
        
        # 필드별 매칭
        title_m = re.search(r"\[하자\s*이력\s*(\d+):\s*([^\]\n]+)\]", block)
        date_m = re.search(r"-\s*발생일자:\s*([\d-]+)", block)
        loc_m = re.search(r"-\s*발생위치:\s*([^\n]+)", block)
        desc_m = re.search(r"-\s*하자\s*내용:\s*([^\n]+)", block)
        action_m = re.search(r"-\s*보수\s*조치:\s*([^\n]+)", block)
        contractor_m = re.search(r"-\s*매칭\s*업체:\s*\[업체\s*([^\]]+)\]\s*([^\n]+)", block)
        cost_m = re.search(r"-\s*복구비용:\s*\$([\d,]+)", block)
        manager_m = re.search(r"계약\s*담당:\s*([^\(]+)\s*\(([^)]+)\)", block)
        
        if title_m and date_m:
            num = title_m.group(1)
            title = title_m.group(2).strip()
            issue_id = f"I_{num.zfill(2)}"
            
            # 1) Issue 노드 추가
            cost = int(cost_m.group(1).replace(",", "")) if cost_m else 0
            location = loc_m.group(1).strip() if loc_m else ""
            desc = desc_m.group(1).strip() if desc_m else ""
            action = action_m.group(1).strip() if action_m else ""
            
            issue_node = {
                "id": issue_id,
                "label": "Issue",
                "properties": {
                    "title": title,
                    "date": date_m.group(1),
                    "location": location,
                    "cost": cost,
                    "description": desc,
                    "action_taken": action
                }
            }
            nodes.append(issue_node)
            
            # 2) Building -> Issue 엣지 추가
            edges.append({
                "source": building_id,
                "target": issue_id,
                "type": "HAS_ISSUE",
                "properties": {}
            })
            
            # 3) Contractor 노드 및 Edge 추가
            if contractor_m:
                c_code = contractor_m.group(1).strip()
                c_name = contractor_m.group(2).strip()
                c_id = f"C_{c_code}"
                
                if c_id not in contractor_cache:
                    contractor_node = {
                        "id": c_id,
                        "label": "Contractor",
                        "properties": {
                            "code": c_code,
                            "company_name": c_name
                        }
                    }
                    nodes.append(contractor_node)
                    contractor_cache[c_id] = c_name
                
                edges.append({
                    "source": issue_id,
                    "target": c_id,
                    "type": "REPAIRED_BY",
                    "properties": {
                        "cost": cost,
                        "completion_date": date_m.group(1)
                    }
                })
            
            # 4) Person (PM/PA/SPM) 노드 및 Edge 추가
            if manager_m:
                role = manager_m.group(1).strip()
                p_name_info = manager_m.group(2).strip()
                # 예: "SPM-John" -> name: "John", role: "Senior Project Manager"
                role_full = "Senior Project Manager" if "SPM" in role else ("Project Manager" if "PM" in role else "Project Architect")
                p_id = f"P_{p_name_info.replace('-', '_')}"
                
                if p_id not in person_cache:
                    person_node = {
                        "id": p_id,
                        "label": "Person",
                        "properties": {
                            "name": p_name_info,
                            "role": role_full
                        }
                    }
                    nodes.append(person_node)
                    person_cache[p_id] = p_name_info
                
                edges.append({
                    "source": p_id,
                    "target": issue_id,
                    "type": "CONTRACTED_BY",
                    "properties": {
                        "role": role_full
                    }
                })

    # 3. JSONL 파일로 출력
    with open(nodes_file, "w", encoding="utf-8") as nf:
        for node in nodes:
            nf.write(json.dumps(node, ensure_ascii=False) + "\n")
            
    with open(edges_file, "w", encoding="utf-8") as ef:
        for edge in edges:
            ef.write(json.dumps(edge, ensure_ascii=False) + "\n")
            
    print(f"Extraction successful!")
    print(f"- Nodes generated: {len(nodes)} and saved to {nodes_file}")
    print(f"- Edges generated: {len(edges)} and saved to {edges_file}")

if __name__ == "__main__":
    main()
