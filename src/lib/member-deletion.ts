type PostgrestErrorLike = { message: string; code?: string | undefined; status?: number | undefined };
type QueryResult = PromiseLike<{ error: PostgrestErrorLike | null }>;

export interface MemberDeletionClient {
  from(table: string): {
    delete(): { eq(column: string, value: string): QueryResult };
    update(values: Record<string, unknown>): { eq(column: string, value: string): QueryResult };
  };
  auth: {
    admin: {
      deleteUser(id: string): Promise<{ error: PostgrestErrorLike | null }>;
    };
  };
}

const DELETE_TARGETS: ReadonlyArray<readonly [table: string, column: string, optional?: boolean]> = [
  ["karma_perks", "user_id"],
  ["karma_redemptions", "user_id"],
  ["karma_entries", "user_id"],
  ["karma_user_cycles", "user_id"],
  ["karma_referrals", "referrer_id"],
  ["rental_requests", "user_id"],
  ["rentals", "user_id"],
  ["user_badges", "user_id"],
  ["notifications", "user_id"],
  ["poll_votes", "user_id"],
  ["poll_responses", "user_id"],
  ["volunteer_applications", "user_id"],
  ["id_document_audit", "target_user_id"],
  ["id_document_audit", "accessed_by"],
  ["cuotas_socios", "socio_id", true],
  ["member_profiles", "user_id"],
  ["member_state", "user_id"],
  ["user_roles", "user_id"],
];

const NULLIFY_TARGETS: ReadonlyArray<readonly [table: string, column: string]> = [
  ["invitations", "accepted_by"],
  ["profiles", "dues_paid_by"],
  ["user_badges", "awarded_by"],
  ["membership_applications", "reviewed_by"],
  ["featured_games", "created_by"],
  ["polls", "created_by"],
];

function isMissingTableError(error: PostgrestErrorLike): boolean {
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|could not find the table/i.test(error.message)
  );
}

function isAuthUserNotFound(error: PostgrestErrorLike): boolean {
  return error.status === 404 || /user not found/i.test(error.message);
}

/**
 * Permanently removes a member's profile, roles, related rows, and auth account.
 * Works whether or not foreign keys to auth.users exist (e.g. external Supabase)
 * and cleans up orphaned profiles whose auth user was already removed.
 */
export async function deleteMemberRecords(
  db: MemberDeletionClient,
  userId: string,
): Promise<void> {
  for (const [table, column, optional] of DELETE_TARGETS) {
    const { error } = await db.from(table).delete().eq(column, userId);
    if (error) {
      if (optional && isMissingTableError(error)) continue;
      throw new Error(`No se pudo limpiar ${table}: ${error.message}`);
    }
  }

  for (const [table, column] of NULLIFY_TARGETS) {
    const { error } = await db.from(table).update({ [column]: null }).eq(column, userId);
    if (error) {
      if (isMissingTableError(error)) continue;
      throw new Error(`No se pudo actualizar ${table}.${column}: ${error.message}`);
    }
  }

  const { error: profileErr } = await db.from("profiles").delete().eq("id", userId);
  if (profileErr) {
    throw new Error(`No se pudo eliminar la ficha del socio: ${profileErr.message}`);
  }

  const { error: authErr } = await db.auth.admin.deleteUser(userId);
  if (authErr && !isAuthUserNotFound(authErr)) {
    throw new Error(authErr.message);
  }
}