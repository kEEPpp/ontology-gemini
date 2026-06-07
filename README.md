# 📚 온톨로지(Ontology) 학습 및 구축 실습 패키지 (Gemini)

이 패키지는 카카오톡 단체 대화방(`KakaoTalk_20260607_1644_12_369_group.txt`)의 실무 대화 내용을 기반으로 하여, 온톨로지의 기본 이론 학습부터 실제 데이터 파싱 및 검증(QA)까지 직접 컴퓨터로 수행하며 공부할 수 있도록 구성된 종합 실습 자료입니다.

---

## 📂 패키지 디렉토리 구조

```
04 Study/Ontology-gemini/
├── README.md                           # 본 문서 (전체 인덱스 및 실행 가이드)
├── 01_concept_guide.md                 # 1편: 온톨로지 개념 및 9문법 이론 학습 자료
├── 02_practice_guide.md                # 2편: 단계별 실습 과제 수행 가이드라인
├── example_data/                       # 실습용 가상 원천 데이터셋 폴더
│   ├── inbody_data.txt                 # 과제 1용: 마른 비만 환자의 인바디 측정 결과지
│   └── building_history.txt            # 과제 2용: 10개년 건물 하자 복구 및 미팅 노트
├── extract_ontology.py                 # 실습용: 건물 이력에서 온톨로지 JSONL을 추출하는 파이썬 코드
├── validate_graph.py                   # 실습용: 추출된 JSONL 파일의 데이터 무결성을 검증하는 QA 스크립트
└── KakaoTalk_20260607_1644_12_369_group.txt # 원천 카카오톡 대화 텍스트 백업 파일
```

---

## 📖 학습 교재 리스트 (Readings)

실습을 진행하기 전에 아래의 마크다운 문서를 차례대로 정독하며 온톨로지의 본질을 학습하세요.

1. **[01. 온톨로지 개념 및 9문법 이론 가이드](file:///c:/Users/HYKP/Vscode/04%20Study/Ontology-gemini/01_concept_guide.md)**
   * Graph RAG와 온톨로지의 결정적 차이점 비교
   * 온톨로지 팩(Ontology Pack)을 구축하기 위한 AI 설계 규칙 **'9문법'** 이해
   * OpenCrab 플랫폼 및 로컬크랩 호환을 위한 `nodes.jsonl` / `edges.jsonl` 구조 학습

2. **[02. 온톨로지 구축 및 검증 실습 가이드](file:///c:/Users/HYKP/Vscode/04%20Study/Ontology-gemini/02_practice_guide.md)**
   * 수동 구축 및 파이썬 자동 구축 실습 과제 상세 안내
   * 단계별 로컬 실습 흐름도와 실행 명령어 해설

---

## 💻 실습 스크립트 실행 방법 (Hands-on Practice)

> **사전 요구사항**: 컴퓨터에 Python이 설치되어 있어야 합니다. 터미널/PowerShell을 열고 이 폴더(`04 Study/Ontology-gemini`)로 이동한 뒤 아래 단계를 실행하세요.

### 1단계: 원천 데이터로부터 온톨로지 그래프 자동 추출
제공된 가상의 10개년 건물 하자 미팅 노트([building_history.txt](file:///c:/Users/HYKP/Vscode/04%20Study/Ontology-gemini/example_data/building_history.txt))를 읽고 정규식 규칙에 맞춰 `Building`, `Issue`, `Contractor`, `Person` 노드와 엣지를 자동 추출합니다.
```bash
python extract_ontology.py
```
* **결과**: 실행 성공 시 하위에 `graph/` 폴더가 생성되고 `nodes.jsonl`과 `edges.jsonl` 파일이 추출됩니다.

### 2단계: 로컬 그래프 데이터 무결성 검증 (QA 테스트)
대화방에서 매우 중요하게 강조된 **3차 검증 단계**를 직접 코드로 실행해 봅니다. 노드 ID의 중복, 존재하지 않는 노드를 가리키는 엣지(Dangling Edge) 등 형식 오류를 검사하고 분석 보고서를 출력합니다.
```bash
python validate_graph.py
```
* **결과**: 콘솔 창에 검증 통과(SUCCESS) 여부 및 노드/엣지 레이블별 상세 통계 그래프 정보가 출력됩니다.

---

## 🔗 대화방 추천 유용한 참고 링크 요약

자료 학습 중에 필요한 도구 및 우수 사례 깃허브 저장소는 아래 링크를 통해 직접 다운로드 받거나 방문하여 실습을 확장할 수 있습니다.

* **[OpenCrab 공식 플랫폼](https://opencrab.sh/)**: 내가 만든 온톨로지 팩(ZIP)을 업로드하고 AI 대화창에서 테스트하는 웹 서비스.
* **[OpenCrab 가이드라인 문서](https://crab-guide.pages.dev/)**: 팩 설계 및 MCP 연동을 위한 공식 튜토리얼 문서.
* **[OpenCrab 공식 Github](https://github.com/AlexAI-MCP/OpenCrab)**: 오픈크랩 데스크톱 앱 소스코드 및 구동 환경 저장소.
* **[로컬크랩 스킬 연동 Github](https://github.com/AlexAI-MCP/crab-skill)**: AI 에이전트 환경에서 로컬크랩 기능을 활용하는 스킬 정의 저장소.
* **[헬스케어 온톨로지 대시보드 데모](https://tteggu87.github.io/demo-healthcare-ontology/)**: 로컬 온톨로지 데이터를 백엔드로 시각화한 모범 연습작.
* **[가이드 맵 웹 사이트](https://opencrab-guide-map.vercel.app/)**: 입문자용 오픈크랩 매뉴얼을 마인드맵 UI 형태로 이쁘게 정리한 지도.
