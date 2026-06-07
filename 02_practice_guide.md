# 🛠️ 02. 온톨로지 구축 및 검증 실습 가이드

이 문서는 제공된 예제 데이터를 기반으로 로컬에서 온톨로지 데이터를 직접 가공, 빌드, 그리고 정밀 검증(QA)하는 단계별 실습 가이드입니다.

---

## 🏃 실습 전체 프로세스 개요

```
[원천 텍스트 데이터] (example_data/)
      │
      ▼ (정규식/파이썬 파싱)
[extract_ontology.py] 실행
      │
      ▼ (nodes.jsonl, edges.jsonl 생성)
[validate_graph.py] 실행 (무결성 및 포맷 검증 QA)
      │
      ▼ (오류가 없다면 ZIP 압축)
[OpenCrab 플랫폼 Ingest] 또는 [개인 AI 에이전트에 이식]
```

---

## 🏋️ 과제 1: 인바디 헬스케어 온톨로지 수동 작성 실습

> **목표**: 인바디 검사 데이터 문서(`example_data/inbody_data.txt`)를 직접 읽어보고, OpenCrab 표준 규격의 JSONL 형식으로 노드와 관계를 메모장이나 에디터로 직접 작성하며 구조를 체득합니다.

### 1) 가이드
* `example_data/inbody_data.txt` 파일에는 피실험자의 인바디 측정 결과(체중, 골격근량, 체지방량 등)가 담겨 있습니다.
* 다음의 스키마에 따라 수동으로 노드와 엣지를 작성해 보세요.
  * **노드 레이블 (Node Labels)**:
    * `User`: 사용자 정보 (속성: name, age)
    * `Biometric`: 신체 정보 지표 (속성: type_name, value, unit)
    * `Guide`: 권장 식단/운동 가이드 (속성: title, detail)
  * **관계 타입 (Edge Types)**:
    * `MEASURED`: User ➡️ Biometric (측정 결과 연결)
    * `RECOMMENDED`: Biometric ➡️ Guide (지표에 따른 맞춤 가이드 추천)

### 2) 예상 작성 결과 구조
* `nodes.jsonl`에 한 줄씩 작성:
  ```json
  {"id": "U_01", "label": "User", "properties": {"name": "김철수", "age": 30}}
  {"id": "B_01", "label": "Biometric", "properties": {"type_name": "골격근량", "value": 28.5, "unit": "kg"}}
  {"id": "G_01", "label": "Guide", "properties": {"title": "단백질 섭취 증가", "detail": "하루에 닭가슴살 200g 섭취 권장"}}
  ```
* `edges.jsonl`에 한 줄씩 작성:
  ```json
  {"source": "U_01", "target": "B_01", "type": "MEASURED", "properties": {"date": "2026-06-07"}}
  {"source": "B_01", "target": "G_01", "type": "RECOMMENDED", "properties": {"priority": "High"}}
  ```

---

## 🏢 과제 2: 파이썬 기반 건물 하자 보수 이력 온톨로지 자동 추출 및 QA 실습

> **목표**: 미팅 노트 형식의 건물 하자 복구 보고서(`example_data/building_history.txt`)를 파이썬 코드로 읽어 노드와 엣지를 자동으로 파싱하여 추출하고, 이를 QA 검증 스크립트로 자체 테스트합니다.

### 1단계: 실습 데이터 확인
* `example_data/building_history.txt`에 기록된 가상의 10년간 건물 하자 및 보수 기록, 업체 정보, 비용 등을 확인합니다.

### 2단계: 파이썬 추출 스크립트 실행
* 워크스페이스 터미널에서 다음 명령어를 실행하여 텍스트 데이터로부터 온톨로지를 자동 추출합니다.
  ```bash
  python extract_ontology.py
  ```
* 실행이 성공하면 하위에 `graph/` 폴더가 생성되고, 그 안에 `nodes.jsonl`과 `edges.jsonl` 파일이 생성됩니다.

### 3단계: 온톨로지 무결성 검증 (QA)
* 온톨로지 파일의 규격이 올바른지, 연결 관계에 모순이나 누락이 없는지 검증하는 QA 스크립트를 작동시킵니다.
  ```bash
  python validate_graph.py
  ```
* 콘솔에 에러 리포트가 발생하는지 확인하고, 에러가 발생했다면 해당 오류(예: 엣지가 가리키는 노드가 존재하지 않는 경우 등)를 해결하여 파일의 품질을 높입니다.

### 4단계: 팩 패키징 및 활용
* 검증을 모두 통과했다면, `graph/nodes.jsonl`과 `graph/edges.jsonl` 그리고 `README.md`를 포함한 폴더를 ZIP 파일로 압축하여 OpenCrab 플랫폼(`https://opencrab.sh/`)에 업로드하여 배포할 수 있는 상태가 됩니다.
