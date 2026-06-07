import os
import json

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    nodes_file = os.path.join(base_dir, "graph", "nodes.jsonl")
    edges_file = os.path.join(base_dir, "graph", "edges.jsonl")
    
    print("==================================================")
    print("🔍 [Quality Assurance] Ontology Graph Validation")
    print("==================================================")
    
    if not os.path.exists(nodes_file):
        print(f"❌ Error: nodes.jsonl not found at {nodes_file}")
        return
        
    if not os.path.exists(edges_file):
        print(f"❌ Error: edges.jsonl not found at {edges_file}")
        return

    errors = []
    node_ids = set()
    node_labels = {}
    
    # 1. nodes.jsonl 검증
    print("1. Validating nodes.jsonl...")
    with open(nodes_file, "r", encoding="utf-8") as f:
        for idx, line in enumerate(f):
            line_num = idx + 1
            line_str = line.strip()
            if not line_str:
                continue
            
            try:
                node = json.loads(line_str)
            except Exception as e:
                errors.append(f"[nodes.jsonl Line {line_num}] Invalid JSON format: {e}")
                continue
                
            # 필수 필드 확인
            for field in ["id", "label", "properties"]:
                if field not in node:
                    errors.append(f"[nodes.jsonl Line {line_num}] Missing required field: '{field}'")
            
            n_id = node.get("id")
            n_label = node.get("label")
            
            if n_id:
                if n_id in node_ids:
                    errors.append(f"[nodes.jsonl Line {line_num}] Duplicate Node ID found: '{n_id}'")
                node_ids.add(n_id)
                
            if n_label:
                node_labels[n_label] = node_labels.get(n_label, 0) + 1

    # 2. edges.jsonl 검증
    print("2. Validating edges.jsonl...")
    edge_types = {}
    with open(edges_file, "r", encoding="utf-8") as f:
        for idx, line in enumerate(f):
            line_num = idx + 1
            line_str = line.strip()
            if not line_str:
                continue
                
            try:
                edge = json.loads(line_str)
            except Exception as e:
                errors.append(f"[edges.jsonl Line {line_num}] Invalid JSON format: {e}")
                continue
                
            # 필수 필드 확인
            for field in ["source", "target", "type", "properties"]:
                if field not in edge:
                    errors.append(f"[edges.jsonl Line {line_num}] Missing required field: '{field}'")
                    
            source = edge.get("source")
            target = edge.get("target")
            e_type = edge.get("type")
            
            # Dangling Edge 검사 (노드 존재 여부 확인)
            if source and source not in node_ids:
                errors.append(f"[edges.jsonl Line {line_num}] Dangling Edge: Source node ID '{source}' does not exist in nodes.jsonl")
            if target and target not in node_ids:
                errors.append(f"[edges.jsonl Line {line_num}] Dangling Edge: Target node ID '{target}' does not exist in nodes.jsonl")
                
            if e_type:
                edge_types[e_type] = edge_types.get(e_type, 0) + 1

    print("==================================================")
    print("📊 Validation Results Report")
    print("==================================================")
    
    if errors:
        print(f"❌ Validation FAILED with {len(errors)} error(s):")
        for err in errors[:20]: # 최대 20개 출력
            print(f"  - {err}")
        if len(errors) > 20:
            print(f"  ...and {len(errors) - 20} more errors.")
        print("\n💡 Tip: Please check the output details and correct nodes.jsonl or edges.jsonl.")
    else:
        print("✅ Validation SUCCESS! No integrity issues found.")
        print("\n📈 Graph Summary Statistics:")
        print(f"  - Total Unique Nodes: {len(node_ids)}")
        print(f"  - Total Relations (Edges): {sum(edge_types.values())}")
        print("\n  - Node Types Distribution:")
        for lbl, count in node_labels.items():
            print(f"    * {lbl}: {count}")
        print("\n  - Edge Types Distribution:")
        for typ, count in edge_types.items():
            print(f"    * {typ}: {count}")
            
    print("==================================================")

if __name__ == "__main__":
    main()
