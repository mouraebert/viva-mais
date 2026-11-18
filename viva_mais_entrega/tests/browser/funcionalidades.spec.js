const { test, expect } = require('@playwright/test');

test('FAQ abre e fecha uma resposta', async ({ page }) => {
  await page.goto('/');
  const pergunta = page.getByRole('button', { name: /O que é o VIVA\+/ });
  const resposta = page.locator('#faq-answer-1');
  await expect(resposta).toBeHidden();
  await pergunta.click();
  await expect(pergunta).toHaveAttribute('aria-expanded', 'true');
  await expect(resposta).toBeVisible();
  await pergunta.click();
  await expect(resposta).toBeHidden();
});

test('formulário rejeita dados inválidos e aceita dados válidos', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Validar formulário' }).click();
  await expect(page.locator('#formMessage')).toContainText('Não foi possível validar');
  await page.locator('#contactName').fill('Maria da Silva');
  await page.locator('#contactEmail').fill('maria@example.com');
  await page.locator('#contactMessage').fill('Gostaria de saber mais sobre o projeto.');
  await page.getByRole('button', { name: 'Validar formulário' }).click();
  await expect(page.locator('#formMessage')).toContainText('Formulário validado com sucesso');
});

test('controles de acessibilidade alteram tamanho e contraste', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Aumentar texto' }).click();
  await expect(page.locator('html')).toHaveCSS('font-size', '17.6px');
  const contraste = page.getByRole('button', { name: 'Alternar alto contraste' });
  await contraste.click();
  await expect(page.locator('body')).toHaveClass(/high-contrast/);
  await expect(contraste).toHaveAttribute('aria-pressed', 'true');
});

test('menu mobile original continua abrindo e fechando', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const toggle = page.locator('#menuToggle');
  const menu = page.locator('#mobileMenu');
  await toggle.click();
  await expect(menu).toHaveClass(/open/);
  await menu.getByRole('link', { name: 'Sobre' }).click();
  await expect(menu).not.toHaveClass(/open/);
});
