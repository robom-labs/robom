// 사이트 화면이 lib/kit 에 넘기는 자료 한 벌(21-W1): 사전 133동작(KitMove 꼴) + 루틴 틀(옛 루틴 · 제자리 틀).
// JSON 을 불러오는 파일이라 화면(브라우저 · 빌드)에서만 써요. 시험은 tests/support/kit-data.mjs 로 같은 값을 읽어요.
import { MOVE_LIST } from "./index";
import { kitRoutinesOf, toKitMoves, type KitRoutinesDoc } from "./kit";
import raw from "./routines.json";

export const KIT_MOVES = toKitMoves(MOVE_LIST);
export const KIT_ROUTINES = kitRoutinesOf(raw as unknown as KitRoutinesDoc);
