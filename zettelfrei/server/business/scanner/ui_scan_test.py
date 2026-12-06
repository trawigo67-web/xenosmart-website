"""Scanner-Ablauf in Mailcut Business (lokal, Test-Helfer auf localhost:47321)."""
import asyncio, json, subprocess, sys
from playwright.async_api import async_playwright
B = "http://localhost:8090"; OUT = "/home/claude/biz/scanner/shots"
import os; os.makedirs(OUT, exist_ok=True)
ses = json.load(open("/home/claude/vid/session.json"))

async def run(lang, mobile=False):
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 390, "height": 844} if mobile else {"width": 1280, "height": 860}, is_mobile=mobile, has_touch=mobile, accept_downloads=True)
        await ctx.add_cookies([{"name": k, "value": v, "url": B} for k, v in ses["cookies"].items()])
        await ctx.add_init_script("try{localStorage.setItem('pw_lang','%s')}catch(e){}" % lang)
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(B + "/business#neu"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.draft=null; go('neu')"); await pg.wait_for_timeout(300)
        tag = f"{lang}_{'m' if mobile else 'd'}"
        await pg.screenshot(path=f"{OUT}/{tag}_1neu.jpg", type="jpeg", quality=80)
        await pg.click("[data-bzact=scan]"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f"{OUT}/{tag}_2modal.jpg", type="jpeg", quality=80)
        res = {"lang": lang, "mobile": mobile}
        if not mobile:
            res["scanner"] = await pg.locator("#bzScanDev option").first.inner_text()
            await pg.click("[data-bzopt=source][data-v=feeder]")
            await pg.click("[data-bzact=scando]"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f"{OUT}/{tag}_3busy.jpg", type="jpeg", quality=80)
            await pg.wait_for_timeout(2500)
            res["pagesAfterFeeder"] = await pg.evaluate("S.draft.pages.length")
            await pg.screenshot(path=f"{OUT}/{tag}_4pages.jpg", type="jpeg", quality=80)
            # aus Ordner: PDF holen
            await pg.click("[data-bzact=scan]"); await pg.wait_for_timeout(1200)
            res["folderFiles"] = await pg.locator("[data-bzfile]").count()
            await pg.click("[data-bzfile='Mahnung_Yildiz.pdf']"); await pg.wait_for_timeout(1200)
            res["pagesAfterFolder"] = await pg.evaluate("S.draft.pages.length")
            res["pdfAdded"] = await pg.evaluate("S.draft.pages.some(p=>p.type==='pdf')")
            res["savedOpts"] = await pg.evaluate("localStorage.getItem('mcb_scanopts')")
            await pg.screenshot(path=f"{OUT}/{tag}_5folder.jpg", type="jpeg", quality=80)
        await br.close()
        res["errors"] = errs
        print(json.dumps(res, ensure_ascii=False))

async def missing(lang):
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx = await br.new_context(viewport={"width": 1280, "height": 860}, accept_downloads=True)
        await ctx.add_cookies([{"name": k, "value": v, "url": B} for k, v in ses["cookies"].items()])
        await ctx.add_init_script("try{localStorage.setItem('pw_lang','%s')}catch(e){}" % lang)
        pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(B + "/business#neu"); await pg.wait_for_timeout(1500); await pg.evaluate("S.draft=null; go('neu')")
        await pg.click("[data-bzact=scan]"); await pg.wait_for_timeout(5000)
        await pg.screenshot(path=f"{OUT}/{lang}_6setup.jpg", type="jpeg", quality=80)
        async with pg.expect_download() as d:
            await pg.click("a[href='/business/Mailcut-Scanner.cmd']")
        dl = await d.value
        print(json.dumps({"setupShown": await pg.locator("text=Mailcut-Scanner.cmd").count() > 0, "download": dl.suggested_filename, "errors": errs}))
        await br.close()

if __name__ == "__main__":
    if sys.argv[1:] == ["missing"]: asyncio.run(missing("tr"))
    else:
        for lang in ("tr", "de", "en"): asyncio.run(run(lang))
        asyncio.run(run("tr", mobile=True))
