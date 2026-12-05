import asyncio, json, sys
from playwright.async_api import async_playwright
B="http://localhost:8090"
errs=[]
async def run(lang, w=390, h=844, dark=False):
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width":w,"height":h}, color_scheme="dark" if dark else "light", is_mobile=True, has_touch=True, locale={"de":"de-DE","tr":"tr-TR","en":"en-GB"}[lang])
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(f"{lang}: {e}"))
        pg.on("console", lambda m: m.type=="error" and errs.append(f"{lang} console: {m.text}"))
        tag=f"{lang}_{w}{'_dark' if dark else ''}"
        await pg.goto(B+"/business?lang="+lang); await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"shots/{tag}_1auth.png", full_page=True)
        await pg.fill("#a_email","baba@example.test"); await pg.fill("#a_pw","testpass123")
        await pg.click("#authf button[type=submit]"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"shots/{tag}_2inbox.png", full_page=True)
        await pg.click(".mi >> nth=0"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"shots/{tag}_3mail.png", full_page=True)
        await pg.click(".chip >> nth=0"); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f"shots/{tag}_4write.png", full_page=True)
        await pg.fill("#w_say","pazartesi 10 da gelirim tamam")
        await pg.click("[data-act=tone][data-v=formell]")
        await pg.click("[data-act=make]"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f"shots/{tag}_5draft.png", full_page=True)
        await pg.click("[data-act=send]"); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"shots/{tag}_6confirm.png")
        await pg.click("[data-act=dosend]"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"shots/{tag}_7sent.png", full_page=True)
        await pg.click("[data-act=home]"); await pg.wait_for_timeout(1200)
        await pg.click("[data-act=folder][data-v=sent]"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f"shots/{tag}_8sentlist.png", full_page=True)
        await pg.click("[data-act=settings]"); await pg.wait_for_timeout(800)
        await pg.screenshot(path=f"shots/{tag}_9settings.png", full_page=True)
        # overflow check
        ov = await pg.evaluate("document.documentElement.scrollWidth > innerWidth+1")
        if ov: errs.append(f"{tag}: horizontal overflow")
        await br.close()
async def main():
    for args in [("tr",),("en",),("tr",320,568),("de",390,844,True),("de",1280,800)]:
        # Sprache vorher setzen über ?lang
        await run(*args)
    print("ERRORS:", errs)
asyncio.run(main())
