import asyncio, hashlib, os, uuid
import requests
from playwright.async_api import async_playwright
BASE='http://localhost:8080'
async def main():
    root=os.environ['APP_SUPABASE_URL'].rstrip('/')+'/rest/v1'
    key=os.environ['APP_SUPABASE_SERVICE_ROLE_KEY']
    headers={'apikey':key,'Content-Type':'application/json','Prefer':'return=representation'}
    if not key.startswith('sb_'): headers['Authorization']='Bearer '+key
    def db(table, method='GET', body=None, query=''):
        r=requests.request(method, root+'/'+table+query, headers=headers, json=body, timeout=30)
        assert r.ok, 'Fixture request failed: '+str(r.status_code)+' '+r.text[:200]
        return r.json() if r.content else []
    old=str(uuid.uuid4()); event=str(uuid.uuid4())
    # resend.dev sink: the email is accepted by Resend but reaches nobody.
    email=f'delivered+{old[:8]}@resend.dev'
    def plant(code, **extra):
        cid=str(uuid.uuid4())
        db('kon_profile_recovery_codes','POST',{'id':cid,'email':email,'code_hash':hashlib.sha256(f'{cid}:{code}'.encode()).hexdigest(),'expires_at':'2099-01-01T00:00:00Z',**extra})
        return cid
    try:
        for eid,name,status in [(old,'Prueba temporal antigua','completed'),(event,'Prueba temporal recuperación','pending')]:
            db('kon_events','POST',{'id':eid,'name':name,'date':'2030-11-01T19:00:00Z','language':'es','module':'social','code_send_mode':'manual','status':status})
        db('kon_participants','POST',{'event_id':old,'name':'María José López García','email':email.upper(),'phone':'600123123','birth_date':'1991-03-07','gender':'Mujer','preference':'Solo amistad'})
        async with async_playwright() as p:
            browser=await p.chromium.launch(headless=True)
            ctx=await browser.new_context(viewport={'width':390,'height':844})
            page=await ctx.new_page(); errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            await page.goto(f'{BASE}/event/{event}/join',wait_until='domcontentloaded')
            await page.locator('form').wait_for(timeout=60000)
            reject=page.get_by_role('button',name='Rechazar',exact=True)
            if await reject.count(): await reject.click()
            await page.get_by_role('button',name='¿Ya has venido antes? Recupera tus datos').click()
            # Unknown address: same answer, no code stored, nothing revealed.
            await page.locator('#recovery-email').fill(f'nadie-{old}@example.invalid')
            await page.get_by_role('button',name='Enviar código',exact=True).click()
            await page.locator('#recovery-code').wait_for(timeout=30000)
            assert db('kon_profile_recovery_codes',query=f'?email=eq.nadie-{old}@example.invalid')==[]
            await page.get_by_role('button',name='Usar otro correo',exact=True).click()
            await page.locator('#recovery-email').fill(email)
            await page.get_by_role('button',name='Enviar código',exact=True).click()
            await page.locator('#recovery-code').wait_for(timeout=30000)
            sent=db('kon_profile_recovery_codes',query=f'?email=eq.{requests.utils.quote(email)}')
            assert len(sent)==1 and len(sent[0]['code_hash'])==64, sent
            await page.screenshot(path='/tmp/browser/recovery/1_code.png')
            plant('135790')
            # Wrong code is refused and counted; name stays empty.
            await page.locator('#recovery-code').fill('000000')
            await page.get_by_role('button',name='Recuperar mis datos',exact=True).click()
            await page.get_by_role('alert').filter(has_text='no es correcto').wait_for(timeout=30000)
            assert await page.get_by_label('Nombre *',exact=True).input_value()==''
            await page.locator('#recovery-code').fill('135790')
            await page.get_by_role('button',name='Recuperar mis datos',exact=True).click()
            await page.get_by_text('¡Hola de nuevo!').wait_for(timeout=30000)
            assert await page.get_by_label('Nombre *',exact=True).input_value()=='María José'
            assert await page.get_by_label('Apellidos *',exact=True).input_value()=='López García'
            assert await page.locator('input[type=tel]').input_value()=='600123123'
            assert await page.locator('input[type=date]').input_value()=='1991-03-07'
            assert await page.locator('#returning-yes').get_attribute('aria-checked')=='true'
            await page.screenshot(path='/tmp/browser/recovery/2_filled.png')
            assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            assert not errors,errors
            await browser.close()
        # The right code is spent after one use; the wrong try was counted.
        rows=db('kon_profile_recovery_codes',query=f'?email=eq.{requests.utils.quote(email)}&order=created_at.desc&limit=1')
        assert rows[0]['used_at'] and rows[0]['attempts']==2, rows
        print('recovery: unknown email silent; wrong code refused; right code fills the form once')
    finally:
        db('kon_profile_recovery_codes','DELETE',query=f'?email=eq.{requests.utils.quote(email)}')
        for eid in (old,event): db('kon_events','DELETE',query='?id=eq.'+eid)
asyncio.run(main())
