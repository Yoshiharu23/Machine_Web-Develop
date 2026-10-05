import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyProfile, parseProfile } from "../../src/features/profile/validation.ts";

test("基本情報は空欄を消去でき、文字数・学年・権限項目の混入を検証する", () => {
  assert.deepEqual(parseProfile({ ...emptyProfile, university: "　架空大学　", faculty: "   " }), { ...emptyProfile, university: "架空大学" });
  assert.ok(parseProfile({ ...emptyProfile, academic_department: "専".repeat(100), study_year: "m1" }));
  for (const input of [{ ...emptyProfile, university: "大".repeat(101) }, { ...emptyProfile, faculty: 42 }, { ...emptyProfile, study_year: "b7" }, { ...emptyProfile, member_id: "other" }, { ...emptyProfile, departments: ["finance"] }, {}, [], null]) assert.equal(parseProfile(input), null);
});
