from playwright.sync_api import sync_playwright
def keys(pg,pin):
    for d in pin: pg.click(f'#lock [data-k="{d}"]')
    pg.wait_for_timeout(500)
R=[]
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={"width":428,"height":926});e=[];pg.on("pageerror",lambda x:e.append(str(x)))
    pg.on("dialog",lambda d:d.accept())
    pg.goto("http://localhost:8766/index.html");pg.wait_for_selector(".hero")
    pg.click('nav [data-tab="respaldo"]');pg.click('[data-a="pinon"]');keys(pg,"1234");keys(pg,"1234")
    R.append(("PIN activado",pg.locator('[data-a="pinoff"]').count()==1))
    pg.reload();pg.wait_for_selector("#lock.show")
    R.append(("pide PIN al abrir",pg.is_visible("#lock")))
    keys(pg,"0000");R.append(("PIN incorrecto rechazado","incorrecto" in pg.inner_text("#lock .lm")))
    keys(pg,"1234");R.append(("PIN correcto desbloquea",not pg.is_visible("#lock")))
    pg.click('nav [data-tab="respaldo"]');pg.click('[data-a="pinoff"]');keys(pg,"1234")
    R.append(("PIN quitado",pg.locator('[data-a="pinon"]').count()==1))
    pg.reload();pg.wait_for_selector(".hero");R.append(("sin PIN abre directo",not pg.is_visible("#lock")))
    R.append(("sin errores JS",not e))
for n,c in R:print("PASS" if c else "FAIL",n)
