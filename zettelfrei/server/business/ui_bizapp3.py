import asyncio, sys
from playwright.async_api import async_playwright
from ui_bizapp2 import login
async def main():
    async with async_playwright() as p:
        br=await p.chromium.launch()
        for lang in ["de","en","tr"]:
            ctx=await br.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
            pg=await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
            await login(pg, lang)
            # Privatbrief anlegen über Datenbank-API der App
            if lang=="de":
                await pg.evaluate("S.db.doc('letters/privat1').set({title:'Kita-Gebühren',sender:'Stadt Köln',status:'offen',bereich:'privat',receivedAt:todayStr(),createdAt:new Date().toISOString(),tasks:[],pages:[],log:[]})")
                await pg.wait_for_timeout(1500)
            await pg.evaluate("go('briefe')"); await pg.wait_for_timeout(800)
            n_all = await pg.locator("#view .item").count()
            await pg.click("[data-bzf=firma]"); await pg.wait_for_timeout(300); n_f = await pg.locator("#view .item").count()
            await pg.click("[data-bzf=privat]"); await pg.wait_for_timeout(300); n_p = await pg.locator("#view .item").count()
            await pg.screenshot(path=f"shots/app_{lang}_7briefe.png", full_page=True)
            # Rolle Steuerberater: eigenes Mitglied auf berater setzen -> privat verschwindet
            me = await pg.evaluate("S.me")
            await pg.evaluate(f"S.db.doc('members/{me}').update({{role:'berater'}})"); await pg.wait_for_timeout(1500)
            await pg.click("[data-bzf='']"); await pg.wait_for_timeout(300)
            n_ber = await pg.locator("#view .item").count()
            await pg.evaluate(f"S.db.doc('members/{me}').update({{role:'adult'}})"); await pg.wait_for_timeout(1200)
            await pg.evaluate("go('familie')"); await pg.wait_for_timeout(600)
            await pg.screenshot(path=f"shots/app_{lang}_8firma.png", full_page=True)
            await pg.evaluate("go('buero')"); await pg.wait_for_timeout(600)
            await pg.screenshot(path=f"shots/app_{lang}_9buero.png", full_page=True)
            ov = await pg.evaluate("document.documentElement.scrollWidth > innerWidth+1")
            print(lang, "all",n_all,"firma",n_f,"privat",n_p,"als berater",n_ber,"overflow",ov,"errs",errs)
            await ctx.close()
        await br.close()
asyncio.run(main())
