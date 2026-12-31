// Talk to a running test copy over its debugging port (PORT, 9477 unless set; PW names the folder playwright is found from)
import { createRequire } from 'node:module'
const { chromium } = createRequire((process.env.PW ?? process.cwd()) + '/package.json')('@playwright/test')
export const connect = async (port = process.env.PORT ?? 9477) => {
  const b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`)
  const page = b.contexts()[0].pages().find((p) => p.url().includes('index.html')) ?? b.contexts()[0].pages()[0]
  page.setDefaultTimeout(6000)
  return { b, page }
}
