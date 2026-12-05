import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        br=await p.chromium.launch(); pg=await (await br.new_context(viewport={"width":390,"height":844},is_mobile=True)).new_page()
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8090/business?lang=tr"); await pg.wait_for_timeout(500)
        await pg.click("[data-act=authmode][data-v=register]")
        await pg.fill("#a_name","Timur"); await pg.fill("#a_email","timur@example.test"); await pg.fill("#a_pw","sifre12345")
        await pg.click("#authf button[type=submit]"); await pg.wait_for_timeout(1200)
        await pg.fill("#c_email","babam@gmail.com"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="shots/conn_gmail.png", full_page=True)
        await pg.fill("#c_email","x@hotmail.com"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="shots/conn_outlook.png", full_page=True)
        await pg.fill("#c_email","baba@example.test"); await pg.fill("#c_pw","falsch")
        await pg.click("#connf button[type=submit]"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path="shots/conn_err.png", full_page=True)
        await pg.fill("#c_pw","testpass"); await pg.click("#connf button[type=submit]"); await pg.wait_for_timeout(2000)
        n = await pg.locator(".mi").count(); print("inbox items", n)
        # new mail
        await pg.click("[data-act=new]"); await pg.wait_for_timeout(400)
        await pg.fill("#w_to","kunde@example.test"); await pg.fill("#w_say","yarın teslimat yapacağız saat 9")
        await pg.click("[data-act=make]"); await pg.wait_for_timeout(1000)
        print("subject:", await pg.input_value("#w_subj"))
        await pg.click("[data-act=changeopen]"); await pg.fill("#w_change","daha kısa"); await pg.click("[data-act=dochange]"); await pg.wait_for_timeout(1000)
        await pg.click("[data-act=send]"); await pg.click("[data-act=dosend]"); await pg.wait_for_timeout(1200)
        print("sent view:", await pg.locator("text=Gönderildi").count())
        # search with turkish
        await pg.click("[data-act=home]"); await pg.wait_for_timeout(1200)
        await pg.fill("#q","toplantı"); await pg.press("#q","Enter"); await pg.wait_for_timeout(1500)
        print("search:", await pg.locator(".mi").count())
        # phishing mail open + attachments
        await pg.fill("#q",""); await pg.press("#q","Enter"); await pg.wait_for_timeout(1500)
        await pg.click(".mi >> text=Stadtwerke"); await pg.wait_for_timeout(1500)
        print("atts:", await pg.locator(".att").count())
        await pg.click("[data-act=settings]"); await pg.wait_for_timeout(600)
        await pg.screenshot(path="shots/settings_timur.png", full_page=True)
        print("errs", errs); await br.close()
asyncio.run(main())
