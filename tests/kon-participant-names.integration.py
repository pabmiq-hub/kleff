import asyncio, os, uuid
import requests
from playwright.async_api import async_playwright
BASE='http://localhost:8080'
async def main():
    root=os.environ['APP_SUPABASE_URL'].rstrip('/')+'/rest/v1'
    key=os.environ['APP_SUPABASE_SERVICE_ROLE_KEY']
    headers={'apikey':key,'Content-Type':'application/json','Prefer':'return=representation'}
    if not key.startswith('sb_'): headers['Authorization']='Bearer '+key
    event=str(uuid.uuid4())
    def db(table, method='GET', body=None, query=''):
        r=requests.request(method, root+'/'+table+query, headers=headers, json=body, timeout=30)
        assert r.ok, 'Fixture request failed: '+str(r.status_code)
        return r.json() if r.content else []
    fields=[{'id':id,'type':kind,'label':label,'required':True,'system':True,**extra} for id,kind,label,extra in [
      ('name','text','Nombre y apellidos',{}),('email','email','Email',{}),('phone','phone','Teléfono',{}),
      ('birth_date','date','Fecha de nacimiento',{}),('gender','select','Género',{'options':['Mujer','Hombre']}),
      ('preference','select','Tipo de conexión',{'options':['Solo amistad']})]]
    try:
        db('kon_events','POST',{'id':event,'name':'Prueba temporal de nombres','date':'2030-11-01T19:00:00Z','language':'en','module':'social','code_send_mode':'manual','custom_age_ranges':['18+'],'custom_registration_form':{'formMode':'custom','fields':fields}})
        async with async_playwright() as p:
            browser=await p.chromium.launch(headless=True)
            for lang,width,height in [('en',360,780),('es',1280,1800)]:
                db('kon_events','PATCH',{'status':'pending','language':lang},'?id=eq.'+event)
                ctx=await browser.new_context(viewport={'width':width,'height':height})
                page=await ctx.new_page(); errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                await page.route('**/api/public/kon/send-*',lambda route:route.fulfill(status=200,json={'success':True}))
                await page.goto(f'{BASE}/event/{event}/join',wait_until='domcontentloaded')
                await page.locator('form').wait_for(timeout=60000)
                reject=page.get_by_role('button',name='Rechazar',exact=True)
                if await reject.count(): await reject.click()
                first=page.get_by_label('First name *' if lang=='en' else 'Nombre *',exact=True)
                await first.fill('Camille Anne')
                await page.get_by_label('Surname(s) *' if lang=='en' else 'Apellidos *',exact=True).fill('de la Torre García')
                await first.locator('..').locator('..').screenshot(path=f'/tmp/browser/kon-names/names-{lang}.png')
                await page.locator('input[type=email]').fill(f'names-{lang}-{event}@example.invalid')
                await page.locator('input[type=tel]').fill('600000000')
                await page.locator('input[type=date]').fill('1990-01-01')
                await page.get_by_role('combobox').nth(0).click()
                await page.get_by_role('option',name='Woman' if lang=='en' else 'Mujer',exact=True).click()
                await page.get_by_role('combobox').nth(1).click()
                await page.get_by_role('option',name='Friendship only' if lang=='en' else 'Solo amistad',exact=True).click()
                await page.get_by_role('checkbox').first.check()
                await page.get_by_role('button',name='Register' if lang=='en' else 'Inscribirme',exact=True).click()
                await page.get_by_text('Registration complete!' if lang=='en' else '¡Registro completado!',exact=True).wait_for(timeout=30000)
                rows=db('kon_participants',query=f'?event_id=eq.{event}&email=eq.names-{lang}-{event}@example.invalid&select=id,name,first_name,last_name')
                assert len(rows)==1 and rows[0]['first_name']=='Camille Anne' and rows[0]['last_name']=='de la Torre García' and rows[0]['name']=='Camille Anne de la Torre García'
                me=rows[0]
                mate=db('kon_participants','POST',{'event_id':event,'name':'María José López García','first_name':'María José','last_name':'López García','gender':'Mujer','preference':'Solo amistad','checked_in':True})[0]
                code='815249' if lang=='en' else '815248'
                db('kon_participants','PATCH',{'checked_in':True,'verification_code':code},'?id=eq.'+me['id'])
                db('kon_events','PATCH',{'status':'active','current_round':1,'rounds':1,'tables':[{'round':1,'tables':[[{'id':me['id'],'name':me['name']},{'id':mate['id'],'name':mate['name']}]]}]},'?id=eq.'+event)
                payload=requests.post(f'{BASE}/api/public/kon/get-table-assignments',json={'eventId':event,'verificationCode':code},timeout=30)
                assert payload.ok and payload.json()['participantName']=='Camille Anne T.'
                assert payload.json()['assignments'][0]['tablemates'][0]['name']=='María José L.'
                await page.goto(f'{BASE}/event/{event}/access',wait_until='domcontentloaded')
                await page.locator('input').first.fill(code)
                await page.get_by_role('button',name='Access' if lang=='en' else 'Acceder',exact=True).click()
                await page.get_by_role('button',name="Yes, that's me" if lang=='en' else 'Sí, soy yo',exact=True).click(timeout=30000)
                await page.get_by_role('tab',name='Tables' if lang=='en' else 'Mesas',exact=True).click(timeout=30000)
                await page.get_by_text('María José L.',exact=True).first.wait_for(timeout=30000)
                await page.screenshot(path=f'/tmp/browser/kon-names/panel-{lang}.png')
                assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                assert not errors,errors
                print(lang+': registration stored separated names; player panel displays compound given names and surname initial')
                changed=db('kon_participants','PATCH',{'name':'Carlos de la Torre'},'?id=eq.'+me['id'])[0]
                assert changed['first_name'] is None and changed['last_name'] is None
                await ctx.close()
            await browser.close()
        bad=requests.post(f'{BASE}/api/public/kon/register-participant',json={'firstName':'Ana','lastName':' '},timeout=30)
        assert bad.status_code==400
        print('Missing surname rejected; stale parts invalidated on full-name correction')
    finally:
        for table in ['kon_participants','kon_event_waitlist']: db(table,'DELETE',query='?event_id=eq.'+event)
        db('kon_events','DELETE',query='?id=eq.'+event)
        print('Temporary event and participants removed')
asyncio.run(main())
