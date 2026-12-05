"""One profile per person and its real history, on isolated events; cleanup in finally.
Run: python3 tests/kon-profile-consolidation.integration.py
Requires the project's own APP_SUPABASE_* environment, never managed auth/data.
"""
import os
import uuid
import requests

url = os.environ["APP_SUPABASE_URL"].rstrip("/") + "/rest/v1"
key = os.environ["APP_SUPABASE_SERVICE_ROLE_KEY"]
headers = {"apikey": key, "Content-Type": "application/json", "Prefer": "return=representation"}
if not key.startswith("sb_"):
    headers["Authorization"] = "Bearer " + key


def call(method, table, query="", body=None):
    response = requests.request(method, f"{url}/{table}{query}", headers=headers, json=body, timeout=30)
    assert response.ok, f"{method} {table} failed ({response.status_code}): {response.text[:200]}"
    return response.json() if response.text else []


tag = uuid.uuid4().hex[:10]
email = f"unificacion-{tag}@example.com"
events = [str(uuid.uuid4()) for _ in range(3)]


def profile():
    rows = call("GET", "kon_global_participants", f"?email=eq.{email}&select=*")
    assert len(rows) == 1, f"expected exactly one profile for the email, found {len(rows)}"
    return rows[0]


try:
    organizer = call("GET", "kon_events", "?select=organizer_id&organizer_id=not.is.null&limit=1")[0]["organizer_id"]
    for index, event_id in enumerate(events):
        call("POST", "kon_events", body={
            "id": event_id, "name": f"Prueba temporal de perfiles {index}", "date": f"2030-11-0{index + 1}T19:00:00Z",
            "module": "social", "organizer_id": organizer, "code_send_mode": "manual",
        })

    # Same person, written three different ways, in three events.
    spellings = [email, f"  {email.upper()} ", email.capitalize()]
    people = [
        call("POST", "kon_participants", body={
            "event_id": event_id, "name": "María José López", "first_name": "María José",
            "last_name": "López", "email": spelling, "phone": "600 11 22 33", "gender": "Mujer",
            "birth_date": "1990-05-04",
        })[0]
        for event_id, spelling in zip(events, spellings)
    ]
    assert len({p["global_participant_id"] for p in people}) == 1, "the three sign-ups must share one profile"
    assert people[0]["email"] == email and people[1]["email"] == spellings[1], "original sign-up data is not rewritten"

    p = profile()
    assert (p["events_registered"], p["events_attended"], p["events_cancelled"], p["events_no_show"]) == (3, 0, 0, 0)
    assert (p["first_name"], p["last_name"], p["birth_date"], p["gender"]) == ("María José", "López", "1990-05-04", "Mujer")

    # Event 1: attended. Event 2: cancelled. Event 3: finished without check-in.
    call("PATCH", "kon_participants", f"?id=eq.{people[0]['id']}", {"checked_in": True})
    call("PATCH", "kon_participants", f"?id=eq.{people[1]['id']}", {"cancelled_at": "2030-11-01T10:00:00Z"})
    call("PATCH", "kon_events", f"?id=eq.{events[2]}", {"status": "completed"})
    p = profile()
    assert (p["events_registered"], p["events_attended"], p["events_cancelled"], p["events_no_show"]) == (3, 1, 1, 1), p
    assert p["last_attended_on"] == "2030-11-01"

    # A check-in on a cancelled sign-up is not an attendance.
    call("PATCH", "kon_participants", f"?id=eq.{people[1]['id']}", {"checked_in": True})
    assert profile()["events_attended"] == 1

    # Removing a sign-up removes it from the history.
    call("DELETE", "kon_participants", f"?id=eq.{people[2]['id']}")
    p = profile()
    assert (p["events_registered"], p["events_no_show"]) == (2, 0)
    print("OK: one profile, history 3 sign-ups -> 1 attended, 1 cancelled, 1 no-show")
finally:
    ids = ",".join(events)
    call("DELETE", "kon_participants", f"?event_id=in.({ids})")
    call("DELETE", "kon_events", f"?id=in.({ids})")
    call("DELETE", "kon_global_participants", f"?email=eq.{email}")
