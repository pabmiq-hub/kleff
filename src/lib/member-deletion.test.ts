import { describe, expect, it } from "vitest";
import { deleteMemberRecords, type MemberDeletionClient } from "./member-deletion";

function makeStub(opts?: {
  failDelete?: Record<string, { message: string; code?: string }>;
  authError?: { message: string; status?: number } | null;
}) {
  const ops: string[] = [];
  const db: MemberDeletionClient = {
    from(table) {
      return {
        delete() {
          return {
            async eq(column, value) {
              ops.push(`DELETE ${table}.${column}=${value}`);
              return { error: opts?.failDelete?.[table] ?? null };
            },
          };
        },
        update(values) {
          return {
            async eq(column, value) {
              ops.push(`UPDATE ${table}.${column}=${value} -> ${JSON.stringify(values)}`);
              return { error: null };
            },
          };
        },
      };
    },
    auth: {
      admin: {
        async deleteUser(id) {
          ops.push(`AUTH_DELETE ${id}`);
          return { error: opts?.authError ?? null };
        },
      },
    },
  };
  return { db, ops };
}

describe("deleteMemberRecords", () => {
  it("deletes dependent rows, profile, and auth user in order", async () => {
    const { db, ops } = makeStub();
    const uid = "061dac64-1fbf-4ea8-8dd1-5e03aa2082d2";

    await deleteMemberRecords(db, uid);

    expect(ops).toContain(`DELETE user_roles.user_id=${uid}`);
    expect(ops).toContain(`DELETE user_badges.user_id=${uid}`);
    expect(ops).toContain(`DELETE notifications.user_id=${uid}`);
    expect(ops).toContain(`DELETE karma_user_cycles.user_id=${uid}`);
    expect(ops).toContain(`DELETE member_profiles.user_id=${uid}`);
    expect(ops).toContain(`DELETE cuotas_socios.socio_id=${uid}`);
    expect(ops).toContain(`UPDATE invitations.accepted_by=${uid} -> {"accepted_by":null}`);
    expect(ops).toContain(`DELETE profiles.id=${uid}`);
    expect(ops).toContain(`AUTH_DELETE ${uid}`);

    expect(ops.indexOf(`DELETE member_profiles.user_id=${uid}`)).toBeLessThan(
      ops.indexOf(`DELETE profiles.id=${uid}`),
    );
    expect(ops.indexOf(`DELETE profiles.id=${uid}`)).toBeLessThan(
      ops.indexOf(`AUTH_DELETE ${uid}`),
    );
  });

  it("tolerates an already-deleted auth user (404) so orphaned profiles are cleaned up", async () => {
    const { db, ops } = makeStub({ authError: { message: "User not found", status: 404 } });
    const uid = "061dac64-1fbf-4ea8-8dd1-5e03aa2082d2";

    await expect(deleteMemberRecords(db, uid)).resolves.toBeUndefined();
    expect(ops).toContain(`DELETE profiles.id=${uid}`);
  });

  it("skips optional cuotas_socios when that table is absent", async () => {
    const { db, ops } = makeStub({
      failDelete: { cuotas_socios: { message: "relation \"public.cuotas_socios\" does not exist", code: "42P01" } },
    });
    await expect(deleteMemberRecords(db, "user-1")).resolves.toBeUndefined();
    expect(ops).toContain("DELETE profiles.id=user-1");
  });

  it("throws if deleting the profile fails", async () => {
    const { db } = makeStub({ failDelete: { profiles: { message: "FK violation" } } });
    await expect(deleteMemberRecords(db, "user-1")).rejects.toThrow("FK violation");
  });

  it("throws on non-404 auth deletion errors", async () => {
    const { db } = makeStub({ authError: { message: "Auth service unavailable", status: 500 } });
    await expect(deleteMemberRecords(db, "user-1")).rejects.toThrow("Auth service unavailable");
  });
});