/**
 * Who matched with whom in a social event. Single source for the results
 * email and the participant account, so both always show the same people.
 */
export interface MatchSelection {
  selector_id: string;
  selected_id: string;
  selection_type: string | null;
  is_super_like?: boolean | null;
}

export interface MatchCrush {
  requester_id: string;
  target_id: string;
}

export interface MatchPair {
  a: string;
  b: string;
  friendship: boolean;
  dating: boolean;
  isSuperMatch: boolean;
}

/**
 * Reciprocal pairs. A super like counts as "both"; an ACCEPTED flechazo is
 * mutual by definition. People who asked not to share their data (`excluded`)
 * never appear in any pair.
 */
export function mutualMatches(
  selections: MatchSelection[],
  acceptedCrushes: MatchCrush[],
  excluded: ReadonlySet<string> = new Set(),
): MatchPair[] {
  const augmented = selections
    .filter((s) => !excluded.has(s.selector_id) && !excluded.has(s.selected_id))
    .map((s) => ({
      selector_id: s.selector_id,
      selected_id: s.selected_id,
      selection_type: s.is_super_like ? "both" : s.selection_type,
      is_super_like: !!s.is_super_like,
    }));
  const augIdx = new Map<string, number>();
  augmented.forEach((s, i) => augIdx.set(`${s.selector_id}->${s.selected_id}`, i));
  for (const cr of acceptedCrushes) {
    if (!cr.requester_id || !cr.target_id) continue;
    if (excluded.has(cr.requester_id) || excluded.has(cr.target_id)) continue;
    const upsert = (from: string, to: string) => {
      const k = `${from}->${to}`;
      const i = augIdx.get(k);
      if (i === undefined) {
        augmented.push({ selector_id: from, selected_id: to, selection_type: "both", is_super_like: true });
        augIdx.set(k, augmented.length - 1);
      } else {
        augmented[i] = { ...augmented[i]!, selection_type: "both", is_super_like: true };
      }
    };
    upsert(cr.requester_id, cr.target_id);
    upsert(cr.target_id, cr.requester_id);
  }

  const pairs: MatchPair[] = [];
  const processed = new Set<string>();
  for (const sel of augmented) {
    const key = [sel.selector_id, sel.selected_id].sort().join("-");
    if (processed.has(key)) continue;
    const reverse = augmented.find((s) => s.selector_id === sel.selected_id && s.selected_id === sel.selector_id);
    if (!reverse) continue;
    const t1 = sel.selection_type || "friendship";
    const t2 = reverse.selection_type || "friendship";
    pairs.push({
      a: sel.selector_id,
      b: sel.selected_id,
      friendship: (t1 === "friendship" || t1 === "both") && (t2 === "friendship" || t2 === "both"),
      dating: (t1 === "dating" || t1 === "both") && (t2 === "dating" || t2 === "both"),
      isSuperMatch: sel.is_super_like || reverse.is_super_like,
    });
    processed.add(key);
  }
  return pairs;
}
