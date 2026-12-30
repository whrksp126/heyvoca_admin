# heyvoca_admin

어드민. Flask 3 는 로그인과 중계만 하고, 실제 기능은 `heyvoca_back` 의 `/admin/*` 에 있다.

- 흐름: React(`frontend/`) → `/auth/login`(세션 쿠키) → `/api/*` → `app/routes/api_proxy.py` 가 관리자 키를 붙여 백엔드 `/admin/*` 로 보낸다. 키는 브라우저에 나가지 않는다.
- 기능 추가: 백엔드 admin 라우트를 만들고 `frontend/src/lib/endpoints.js` 에 호출 함수를 더한다. 이 저장소에 라우트를 만들 필요는 없다.
- DB 는 백엔드와 같은 것을 쓴다. 스키마 변경은 `heyvoca_service` 에서만.
- `frontend/src/features/gaGuide/gaCatalog.js` 는 마케팅 팀원이 보는 GA 이벤트 안내다. 이벤트가 바뀌면 같이 고친다.

```bash
cd frontend && npm run build && cd .. && docker compose -f docker-compose.local.yml up --build -d   # 로컬 5101
./deploy.sh dev|prod    # 서버에서 git pull 후 빌드
```
