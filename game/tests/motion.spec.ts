import { test, expect, type Page } from '@playwright/test'

// Sample the projection actually used by the WebGL program across several frames.
function projections(page: Page) {
  return page.evaluate(async () => {
    const gl = document.querySelector('canvas')!.getContext('webgl2')!
    const values = new Set<number>()
    for (let i = 0; i < 12; i++) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      const program = gl.getParameter(gl.CURRENT_PROGRAM)
      if (!program) continue
      const loc = gl.getUniformLocation(program, 'projectionMatrix')
      if (loc) values.add(gl.getUniform(program, loc)[0])
    }
    return values.size
  })
}
test('motion follows device changes, persists overrides and keeps the tour still', async ({ page }) => {
  const root = page.locator('html')
  const bag = page.locator('nav [data-key=bag]')
  const choice = page.locator('#motion')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('canvas')).toHaveAttribute('data-adult', 'female')
  await bag.click()
  await expect(choice).toHaveValue('system')
  await expect(root).toHaveAttribute('data-reduce-motion', '')
  await expect(bag).toHaveCSS('transition-duration', '0s')
  await choice.selectOption('full')
  await expect(root).not.toHaveAttribute('data-reduce-motion')
  await choice.selectOption('reduce')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await expect(page.locator('canvas')).toHaveAttribute('data-adult', 'female')
  await bag.click()
  await expect(choice).toHaveValue('reduce')
  await expect(root).toHaveAttribute('data-reduce-motion', '')
  await choice.selectOption('system')
  await expect(root).not.toHaveAttribute('data-reduce-motion')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(root).toHaveAttribute('data-reduce-motion', '')
  await page.locator('nav [data-key=map]').click()
  await page.locator('[data-key=tour]').click()
  await expect(page.locator('canvas')).toHaveAttribute('data-houses', '30')
  await expect.poll(() => projections(page)).toBe(1)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => projections(page)).toBeGreaterThan(1)
})
