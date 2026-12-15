// node render.mjs <dir>: every <id>.html in the folder becomes <id>.png (2x, the #page element) and <id>.clean.pdf (vector, page-sized).
import { createRequire } from 'node:module'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const { chromium } = createRequire('/home/diablo/Documents/GitHub/simblip/package.json')('playwright-core')
const dir = resolve(process.argv[2])
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] })
const ctx = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1200, height: 1400 } })
for (const f of readdirSync(dir).filter((x) => x.endsWith('.html'))) {
  const id = f.replace('.html', ''), page = await ctx.newPage()
  await page.setContent(readFileSync(`${dir}/${f}`, 'utf8'), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready)
  const el = page.locator('#page'), box = await el.boundingBox()
  await el.screenshot({ path: `${dir}/${id}.png` })
  await page.addStyleTag({ content: `@page{size:${Math.ceil(box.width)}px ${Math.ceil(box.height)}px;margin:0}html,body{margin:0}` })
  await page.pdf({ path: `${dir}/${id}.clean.pdf`, width: `${Math.ceil(box.width)}px`, height: `${Math.ceil(box.height)}px`, printBackground: true, pageRanges: '1' })
  await page.close(); console.log(id, Math.round(box.width), Math.round(box.height))
}
await browser.close()
