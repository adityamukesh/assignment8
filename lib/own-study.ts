import { UserError } from "./http.ts";
import { getOwnerHash } from "./session.ts";
import { getOwnStudy } from "./studies.ts";

export type StudyContext = { params: Promise<{ id: string }> };

// Used by every owner-only route. A wrong owner gets the same reply as a missing
// study, so nobody can find out which studies exist.
export async function requireOwnStudy({ params }: StudyContext) {
  const study = await getOwnStudy((await params).id, await getOwnerHash());
  if (!study) throw new UserError(404, "This study was not found in this browser.");
  return study;
}
