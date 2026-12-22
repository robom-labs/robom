# 은퇴한 화면 시험

시안 2판(2026-12-21)으로 화면이 바뀌어 더는 그 화면이 없는 시험을 여기 둡니다. CI(`scripts/e2e-page-*`)는 이 폴더를 돌리지 않습니다.

- `e2e-page-meet-map.mjs`, `e2e-page-meet-search.mjs`: 회원 정모 찾기 지도판(`.mf-list .mf-card`, 지도 칩 · 이 지역에서 다시 찾기). 시안 2판 MeetA 에서 회원 정모 탭은 목록(`.m3-list`)이 되었고, 서버 찾기(list_meetups_in · 시·군·구 이름만)는 `e2e-page-meet-v2.mjs` 회원 칸이 봅니다. 손님 동네 개수(`MeetFind` 손님)는 `e2e-page-gate.mjs` 가 봅니다.
