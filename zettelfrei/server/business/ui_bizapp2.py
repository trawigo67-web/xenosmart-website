import asyncio, zipfile, io, sys, json
from playwright.async_api import async_playwright
B="http://localhost:8090"
async def login(pg, lang, email="timur@example.test", pw="sifre12345"):
    await pg.goto(B+"/business?lang="+lang); await pg.wait_for_timeout(1000)
    await pg.locator("#zfAuth button", has_text={"tr":"Zaten hesabım var","de":"Ich habe schon ein Konto","en":"I already have an account"}[lang]).click()
    await pg.locator("#zfAuth input[type=email]").fill(email); await pg.locator("#zfAuth input[type=password]").fill(pw)
    await pg.locator("#zfAuth button[type=submit]").click(); await pg.wait_for_timeout(2500)
async def main(lang="tr", w=390):
    async with async_playwright() as p:
        br=await p.chromium.launch()
        ctx=await br.new_context(viewport={"width":w,"height":844},is_mobile=w<800,has_touch=w<800,accept_downloads=True)
        pg=await ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await login(pg, lang)
        # Brief erfassen
        await pg.evaluate("go('neu')"); await pg.wait_for_timeout(600)
        await pg.set_input_files("#fileIn", "brief.jpg"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"shots/app_{lang}_2neu.png", full_page=True)
        await pg.click("[data-act=analyze]"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f"shots/app_{lang}_3review.png", full_page=True)
        vals = {k: await pg.locator(f'[data-f="{k}"]').input_value() for k in ["belegart","rechnungsnr","netto","ust","ustSatz","buchKat"]}
        print("review fields:", vals)
        await pg.click("[data-act=saveDraft]"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f"shots/app_{lang}_4sheet.png", full_page=True)
        # Detail: Planen-Bereich aufklappen falls vorhanden
        await pg.click("[data-act=closeSheet]") if await pg.locator("[data-act=closeSheet]").count() else None
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=f"shots/app_{lang}_5list.png", full_page=True)
        # Büro
        await pg.evaluate("go('buero')"); await pg.wait_for_timeout(800)
        await pg.select_option("#bzMonth", "2026-11"); await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"shots/app_{lang}_6buero.png", full_page=True)
        async with pg.expect_download() as dl:
            await pg.click("[data-bzact=zip]")
        d = await dl.value; path=await d.path(); print("download:", d.suggested_filename)
        z=zipfile.ZipFile(path); print("zip:", z.namelist()); print(z.read(z.namelist()[0]).decode("utf-8-sig")[:600])
        print("zip test:", z.testzip())
        await br.close(); print("errs",errs)
asyncio.run(main(*(sys.argv[1:2] or ["tr"])))
