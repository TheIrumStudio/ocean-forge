# Ocean Forge

[**오프라인 데모 내려받기**](https://github.com/TheIrumStudio/ocean-forge/raw/refs/heads/main/docs/Ocean-Forge.html) · [ZIP](https://github.com/TheIrumStudio/ocean-forge/archive/refs/heads/main.zip)

해양 조사선 **해무 07**과 바다를 HTML 한 파일로 만듭니다. 뱃머리에서 흩어지는 물보라를 가까이 보거나, 노을과 폭풍 속에서 선박이 어떻게 움직이는지 살펴보세요. 직접 만든 GLB 선박으로 교체할 수도 있습니다.

[English](README.md) · [Codex 스킬](skills/ocean-forge/SKILL.md) · [비영리 이용 조건](LICENSE) · [영리 이용 계약](COMMERCIAL.md)

![바다 위를 항해하는 해무 07](docs/preview.jpg)

## 시작하기

Node.js 22와 npm을 준비하고 저장소 최상위에서 실행하세요.

```sh
npm ci
npm test
```

WebGL 2 브라우저에서 `dist/index.html`을 엽니다. 모델과 프로그램, 셰이더, 이용 조건이 파일에 포함돼 있어 감상할 때 서버나 API 키가 필요 없습니다.

| 조작 | 동작 |
| --- | --- |
| 드래그, 휠, 두 손가락 | 회전과 확대 |
| 1 / 2 / 3 | 한낮 / 노을 / 폭풍 |
| C / R / O | 시점 5종 전환 / 처음 시점 / 자동 회전 |
| Space / H / F / P | 일시 정지 / 조작부 숨김 / 전체 화면 / 성능 표시 |

폭풍 장면에서 번개가 번쩍입니다. 운영체제에서 동작 줄이기를 켜면 일시 정지 상태로 시작하며 번개가 꺼집니다.

## 내 배 띄우기

```sh
npm run build -- --model ./boat.glb --bow=+z --length=44 --draft=.17 --waves=.8 --wake=.6 --motion=.75 --weather=dusk
```

`custom/index.html`을 엽니다. 결과물에 **메타데이터를 포함한 원본 GLB 전체**가 들어갑니다. 비공개 모델로 만든 파일은 공유하지 마세요. `--model`을 생략하면 항상 해무 07을 사용해 `dist/index.html`을 만듭니다. 다시 실행하면 각 경로의 기존 결과물이 교체됩니다.

Y축이 위를 향하는 GLB 2.0을 사용하세요. 불투명 단색 재질과 삼각형 메시로 구성하고 텍스처, 애니메이션, 리깅, 모프, 확장, 압축, 외부 참조를 제거합니다. 메시 변환을 꼭짓점에 적용하고 기본 재질 색을 바탕으로 음영을 계산합니다. 사용자 모델의 꼭짓점 색은 반영하지 않습니다. [설정표](skills/ocean-forge/references/tuning.md)에서 선수 방향, 길이, 잠기는 높이, 파고, 항적, 흔들림을 조절하는 법을 확인하세요.

## Codex에서 사용하기

[skills/ocean-forge](skills/ocean-forge/) 폴더를 프로젝트의 `.agents/skills/` 아래에 복사하세요.

> $ocean-forge ferry.glb를 길이 42m로 맞춰줘. 선수는 -Z 방향이야. 노을 장면에서 물보라를 줄이고 옆에서 수면 높이를 확인해줘.

## 구현과 검증

184m와 23m 구역에 128×128 역 FFT를 적용합니다. 큰 파도의 높이를 10개 지점에서 읽어 배의 상하 운동과 기울기를 계산합니다. 항적은 선체의 길이와 폭에 맞춘 근사 효과입니다. 실제 선박의 거동을 예측하거나 항해에 사용하지 마세요.

`npm test`는 예제를 다시 빌드하고 GLB 구조, 사용자 모델의 배치, 파도 에너지와 반복 경계, 반정밀도 값, 모델 내장 여부와 고지를 검사합니다. 실제 그래픽 출력은 사용할 기기에서 별도로 확인하세요.

## 이용 조건

해무 07과 Ocean Forge © 2026 The Irum Studio Co., Ltd. [비영리 이용 조건](LICENSE)에 따라 비영리 목적은 무료이며 영리 이용에는 [사전 유료 서면 계약](COMMERCIAL.md)이 필요합니다. 재배포할 때 저작권 고지와 이용 조건을 유지하고 변경 사항을 밝히세요. [Three.js에는 MIT 라이선스](skills/ocean-forge/assets/site/THREE-LICENSE.txt)가 적용됩니다.
