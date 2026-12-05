"""«Mi cuenta» end to end on isolated events: sign-in by emailed code, history, connections, avatar.
Run: python3 tests/kon-account.integration.py   (needs the dev server and the project's own APP_SUPABASE_*)
Uses Resend's sink address, so no real inbox is touched; cleanup in finally.
"""
import asyncio, hashlib, os, uuid
import requests
from playwright.async_api import async_playwright

BASE = 'http://localhost:8080'
SHOTS = '/tmp/browser/account'
root = os.environ['APP_SUPABASE_URL'].rstrip('/') + '/rest/v1'
key = os.environ['APP_SUPABASE_SERVICE_ROLE_KEY']
headers = {'apikey': key, 'Content-Type': 'application/json', 'Prefer': 'return=representation'}
if not key.startswith('sb_'):
    headers['Authorization'] = 'Bearer ' + key


def db(table, method='GET', body=None, query=''):
    r = requests.request(method, root + '/' + table + query, headers=headers, json=body, timeout=30)
    assert r.ok, f'{method} {table}: {r.status_code} {r.text[:200]}'
    return r.json() if r.text else []


async def main():
    tag = uuid.uuid4().hex[:10]
    me = f'delivered+cuenta{tag}@resend.dev'
    q = requests.utils.quote
    past, nxt = str(uuid.uuid4()), str(uuid.uuid4())
    others = [f'cuenta-{n}-{tag}@example.com' for n in ('amiga', 'oculta', 'sinmatch')]
    try:
        organizer = db('kon_events', query='?select=organizer_id&organizer_id=not.is.null&limit=1')[0]['organizer_id']
        db('kon_events', 'POST', {'id': past, 'name': 'Prueba temporal pasada', 'date': '2026-11-01', 'module': 'social', 'organizer_id': organizer, 'code_send_mode': 'manual', 'status': 'completed', 'event_location': 'Sala de pruebas'})
        db('kon_events', 'POST', {'id': nxt, 'name': 'Prueba temporal próxima', 'date': '2031-01-10', 'module': 'social', 'organizer_id': organizer, 'code_send_mode': 'manual'})

        def person(event, name, first, last, email, **extra):
            return db('kon_participants', 'POST', {'event_id': event, 'name': name, 'first_name': first, 'last_name': last, 'email': email, **extra})[0]['id']

        mine = person(past, 'Laura Pruebas Test', 'Laura', 'Pruebas Test', me.upper(), checked_in=True)
        person(nxt, 'Laura Pruebas Test', 'Laura', 'Pruebas Test', me)
        friend = person(past, 'Carlos de la Torre', 'Carlos', 'de la Torre', others[0], phone='600 000 001', checked_in=True)
        hidden = person(past, 'Ester Oculta', 'Ester', 'Oculta', others[1], phone='600 000 002', checked_in=True, exclude_from_matches=True)
        oneway = person(past, 'Pol Sinmatch', 'Pol', 'Sinmatch', others[2], phone='600 000 003', checked_in=True)
        sel = lambda a, b, t: {'event_id': past, 'selector_id': a, 'selected_id': b, 'selection_type': t}
        db('kon_participant_selections', 'POST', [sel(mine, friend, 'friendship'), sel(friend, mine, 'both'), sel(mine, hidden, 'both'), sel(hidden, mine, 'both'), sel(mine, oneway, 'both')])

        def plant(code):
            cid = str(uuid.uuid4())
            db('kon_profile_recovery_codes', 'DELETE', query=f'?email=eq.{q(me)}')
            db('kon_profile_recovery_codes', 'POST', {'id': cid, 'email': me, 'code_hash': hashlib.sha256(f'{cid}:{code}'.encode()).hexdigest(), 'expires_at': '2099-01-01T00:00:00Z'})

        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, locale='es-ES')
            page = await ctx.new_page(); errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            await page.goto(f'{BASE}/mi-cuenta', wait_until='domcontentloaded')
            await page.locator('#account-email').wait_for(timeout=60000)
            reject = page.get_by_role('button', name='Rechazar', exact=True)
            if await reject.count(): await reject.click()
            await page.screenshot(path=f'{SHOTS}/1_signin.png')
            await page.locator('#account-email').fill(me)
            await page.get_by_role('button', name='Enviar código', exact=True).click()
            await page.locator('#account-code').wait_for(timeout=30000)
            assert len(db('kon_profile_recovery_codes', query=f'?email=eq.{q(me)}')) == 1
            plant('246810')
            await page.locator('#account-code').fill('111111')
            await page.get_by_role('button', name='Entrar', exact=True).click()
            await page.get_by_role('alert').filter(has_text='no es correcto').wait_for(timeout=30000)
            await page.locator('#account-code').fill('246810')
            await page.get_by_role('button', name='Entrar', exact=True).click()
            await page.get_by_text('Hola, Laura').wait_for(timeout=30000)

            # History: attended past event + upcoming one with its panel link.
            body = await page.locator('main').inner_text()
            assert 'Prueba temporal pasada' in body and 'Asistido' in body and 'Sala de pruebas' in body, body
            assert 'Prueba temporal próxima' in body and 'Próximo' in body, body
            assert await page.get_by_role('link', name='Abrir mi panel del evento').count() == 1
            await page.screenshot(path=f'{SHOTS}/2_events.png')

            # Results not sent yet: no connections visible at all.
            await page.get_by_role('tab', name='Conexiones').click()
            await page.get_by_text('Cuando termine un evento').wait_for(timeout=10000)
            assert 'Carlos' not in await page.locator('main').inner_text()

            # Once the results email went out, only real mutual matches show.
            db('kon_email_logs', 'POST', {'event_id': past, 'participant_id': mine, 'email_type': 'match', 'status': 'sent'})
            await page.reload(wait_until='domcontentloaded')
            await page.get_by_text('Hola, Laura').wait_for(timeout=30000)  # session survives reload
            await page.get_by_role('tab', name='Conexiones').click()
            await page.get_by_text('Carlos T.').wait_for(timeout=10000)
            body = await page.locator('main').inner_text()
            assert '600 000 001' in body and 'Amistad' in body and 'Ligue' not in body, body
            assert 'Ester' not in body and '600 000 002' not in body, 'excluded person leaked'
            assert 'Pol' not in body, 'one-way selection is not a connection'
            assert 'Torre' not in body, 'surname must stay abbreviated'
            await page.screenshot(path=f'{SHOTS}/3_connections.png')

            # Avatar: customise, save, persists after reload.
            await page.get_by_role('tab', name='Avatar').click()
            await page.get_by_role('button', name='Aleatorio').click()
            await page.get_by_role('button', name='Guardar avatar').click()
            await page.get_by_text('Avatar guardado').wait_for(timeout=30000)
            saved = db('kon_global_participants', query=f'?email=eq.{q(me)}&select=avatar_url,avatar_config')
            assert len(saved) == 1 and saved[0]['avatar_url'].startswith('data:image/svg+xml') and saved[0]['avatar_config']['eyes'], saved
            await page.screenshot(path=f'{SHOTS}/4_avatar.png')
            assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')

            # The same browser fills the sign-up form without a new code.
            await page.goto(f'{BASE}/event/{nxt}/join', wait_until='domcontentloaded')
            await page.get_by_role('button', name='Rellenar con mis datos guardados').click(timeout=60000)
            await page.get_by_text('¡Hola de nuevo!').wait_for(timeout=30000)
            assert await page.get_by_label('Nombre *', exact=True).input_value() == 'Laura'

            # Signing out forgets the session.
            await page.goto(f'{BASE}/mi-cuenta', wait_until='domcontentloaded')
            await page.get_by_role('button', name='Salir').click(timeout=30000)
            await page.locator('#account-email').wait_for(timeout=10000)
            assert not errors, errors
            await browser.close()
        print('account: code sign-in, history, connections only after results, exclusions hidden, avatar saved, form autofill, sign-out')
    finally:
        db('kon_profile_recovery_codes', 'DELETE', query=f'?email=eq.{q(me)}')
        ids = f'({past},{nxt})'
        db('kon_email_logs', 'DELETE', query=f'?event_id=in.{ids}')
        db('kon_participant_selections', 'DELETE', query=f'?event_id=in.{ids}')
        db('kon_participants', 'DELETE', query=f'?event_id=in.{ids}')
        db('kon_events', 'DELETE', query=f'?id=in.{ids}')
        for e in [me] + others:
            db('kon_global_participants', 'DELETE', query=f'?email=eq.{q(e)}')

asyncio.run(main())
